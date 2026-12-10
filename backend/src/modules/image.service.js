import ImageKit from "imagekit";
import sharp from "sharp";

let _imagekit = null;
function getImageKit() {
    if (_imagekit) return _imagekit;
    const { IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, IMAGEKIT_URL_ENDPOINT } =
        process.env;

    if (!IMAGEKIT_PUBLIC_KEY || !IMAGEKIT_PRIVATE_KEY || !IMAGEKIT_URL_ENDPOINT) {
        throw new MediaUploadError(
            "[ImageKit] Missing env: IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, IMAGEKIT_URL_ENDPOINT",
            { status: 500 }
        );
    }

    _imagekit = new ImageKit({
        publicKey: IMAGEKIT_PUBLIC_KEY,
        privateKey: IMAGEKIT_PRIVATE_KEY,
        urlEndpoint: IMAGEKIT_URL_ENDPOINT,
    });
    return _imagekit;
}

const DEFAULT_FOLDER = "/portfolio";
const MB = 1024 * 1024;

export const MAX_IMAGE_SIZE_MB = Number(process.env.MAX_IMAGE_UPLOAD_MB) || 5;
export const MAX_IMAGE_SIZE = MAX_IMAGE_SIZE_MB * MB;
export const MAX_VIDEO_SIZE = 100 * MB;
export const ALLOWED_IMAGE_MIME_TYPES = new Set([
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
]);

const WEBP_QUALITY = 80;
const IMAGE_MAX_WIDTH = 2000;

export class MediaUploadError extends Error {
    constructor(message, { status = 400, cause } = {}) {
        super(message, { cause });
        this.name = "MediaUploadError";
        this.status = status;
    }
}

const normalizeFolder = (folder) => {
    const clean = String(folder || DEFAULT_FOLDER)
        .replace(/\.\./g, "")
        .replace(/\/+/g, "/")
        .replace(/\/$/, "");
    return clean.startsWith("/") ? clean : `/${clean}`;
};

const sanitizeFileName = (name = "file") =>
    name.replace(/[^\w.\-]+/g, "_").slice(0, 100);

const withExtension = (name, ext) =>
    `${sanitizeFileName(name).replace(/\.[^.]+$/, "")}.${ext}`;

/** Returns "image" | "video" */
const getMediaType = (file) => {
    if (!file || !file.buffer) {
        throw new MediaUploadError("File is required");
    }

    if (typeof file.size !== "number" || file.size <= 0) {
        throw new MediaUploadError("Uploaded file is empty (0 bytes).", {
            status: 400,
        });
    }

    const mime = (file.mimetype || "").toLowerCase();
    const type = mime.split("/")[0];
    if (type !== "image" && type !== "video") {
        throw new MediaUploadError(`Unsupported file type: ${file.mimetype}`, {
            status: 415,
        });
    }

    if (type === "image" && !ALLOWED_IMAGE_MIME_TYPES.has(mime)) {
        throw new MediaUploadError(
            "Unsupported image format. Allowed formats: JPEG, JPG, PNG, WebP.",
            { status: 415 },
        );
    }

    const max = type === "image" ? MAX_IMAGE_SIZE : MAX_VIDEO_SIZE;
    if (file.size > max) {
        throw new MediaUploadError(
            `${type === "image" ? "Image" : "Video"} size exceeds the maximum allowed limit of ${max / MB}MB.`,
            {
                status: 413,
            },
        );
    }

    return type;
};

/** Image -> WebP: auto-rotate (EXIF), resize, metadata strip, animated GIF support. */
const toWebp = async (buffer) => {
    try {
        return await sharp(buffer, { animated: true })
            .rotate()
            .resize({ width: IMAGE_MAX_WIDTH, withoutEnlargement: true })
            .webp({ quality: WEBP_QUALITY, effort: 5 })
            .toBuffer();
    } catch (error) {
        throw new MediaUploadError("Invalid or corrupted image", {
            status: 422,
            cause: error,
        });
    }
};

/**
 * Upload image (saved as WebP) or video (saved as-is, max 100MB).
 * @param {Express.Multer.File} file
 * @param {string} [folder="/portfolio"]
 * @param {string[]} [tags=[]]
 */
export async function uploadMedia(file, folder = DEFAULT_FOLDER, tags = []) {
    const type = getMediaType(file);
    const ik = getImageKit();

    const payload =
        type === "image"
            ? {
                  file: await toWebp(file.buffer),
                  fileName: withExtension(file.originalname, "webp"),
              }
            : {
                  file: file.buffer,
                  fileName: sanitizeFileName(file.originalname),
              };

    try {
        const result = await ik.upload({
            ...payload,
            folder: normalizeFolder(folder),
            useUniqueFileName: true,
            tags,
        });

        return {
            type,
            url: result.url,
            fileId: result.fileId,
            filePath: result.filePath,
            name: result.name,
            thumbnailUrl: result.thumbnailUrl,
        };
    } catch (error) {
        throw new MediaUploadError("Media upload failed", {
            status: 502,
            cause: error,
        });
    }
}

export async function deleteMedia(fileId) {
    if (!fileId) {
        throw new MediaUploadError("fileId is required");
    }

    const ik = getImageKit();
    try {
        await ik.deleteFile(fileId);
    } catch (error) {
        throw new MediaUploadError("Media delete failed", {
            status: 502,
            cause: error,
        });
    }
}

/**
 * Generates short-lived ImageKit client upload authentication parameters.
 * Never exposes IMAGEKIT_PRIVATE_KEY.
 */
export function getImageKitAuthParams(folder = "/portfolio/work-videos") {
    const ik = getImageKit();
    const authParams = ik.getAuthenticationParameters();
    return {
        ...authParams,
        publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
        urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT,
        folder: normalizeFolder(folder),
    };
}

/**
 * Verifies that an asset exists in ImageKit, belongs to the expected folder,
 * and returns its authoritative ImageKit metadata.
 */
export async function verifyImageKitAsset({
    fileId,
    url,
    expectedFolder = "/portfolio/work-videos",
    requireVideo = true,
    maxSizeBytes = 150 * MB,
}) {
    if (!fileId || typeof fileId !== "string") {
        throw new MediaUploadError("Valid ImageKit fileId is required", {
            status: 400,
        });
    }

    const ik = getImageKit();
    let details;
    try {
        details = await ik.getFileDetails(fileId);
    } catch (error) {
        throw new MediaUploadError("Uploaded asset could not be verified in ImageKit", {
            status: 400,
            cause: error,
        });
    }

    const normalizedFolder = normalizeFolder(expectedFolder);
    const filePath = String(details?.filePath || "");
    if (!filePath.startsWith(`${normalizedFolder}/`)) {
        throw new MediaUploadError(
            `Asset folder mismatch. Expected upload under ${normalizedFolder}`,
            { status: 403 }
        );
    }

    const fileSize = Number(details?.size || 0);
    if (!Number.isFinite(fileSize) || fileSize <= 0) {
        throw new MediaUploadError("Verified ImageKit asset has invalid size", {
            status: 400,
        });
    }
    if (maxSizeBytes && fileSize > maxSizeBytes) {
        throw new MediaUploadError(
            `Verified ImageKit asset exceeds maximum allowed size (${Math.round(maxSizeBytes / MB)}MB)`,
            { status: 413 }
        );
    }

    if (requireVideo) {
        const mime = String(details?.mime || "").toLowerCase();
        const isVideoMime = mime.startsWith("video/");
        const isVideoExt = /\.(mp4|mov|webm|mkv|m4v|avi)$/i.test(filePath);
        if (!isVideoMime && !isVideoExt) {
            throw new MediaUploadError("Verified ImageKit asset is not a supported video", {
                status: 415,
            });
        }
    }

    const authoritativeUrl = String(details?.url || "");
    if (!authoritativeUrl) {
        throw new MediaUploadError("Verified ImageKit asset has no URL", {
            status: 502,
        });
    }

    // Reject mismatched client-supplied URLs (allow query params stripped comparison)
    if (url) {
        const cleanClientUrl = String(url).split("?")[0];
        const cleanAuthUrl = authoritativeUrl.split("?")[0];
        if (cleanClientUrl !== cleanAuthUrl) {
            throw new MediaUploadError("Submitted video URL does not match verified ImageKit asset", {
                status: 403,
            });
        }
    }

    return {
        fileId: details.fileId,
        url: authoritativeUrl,
        filePath,
        name: details.name,
        size: details.size,
        mime: details.mime || null,
    };
}

// Backward compatible aliases
export const uploadImage = uploadMedia;
export const deleteImage = deleteMedia;
export const ImageUploadError = MediaUploadError;

const imageService = {
    uploadMedia,
    uploadImage,
    deleteMedia,
    deleteImage,
    getImageKitAuthParams,
    verifyImageKitAsset,
    MediaUploadError,
    ImageUploadError: MediaUploadError,
};

export default imageService;
