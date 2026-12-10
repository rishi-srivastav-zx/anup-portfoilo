/**
 * Central configuration and validation for Dashboard image uploads.
 * Change MAX_IMAGE_UPLOAD_MB here to update all Dashboard uploaders consistently.
 */
export const MAX_IMAGE_UPLOAD_MB = Number(process.env.NEXT_PUBLIC_MAX_IMAGE_UPLOAD_MB) || 5;
export const MAX_IMAGE_UPLOAD_BYTES = MAX_IMAGE_UPLOAD_MB * 1024 * 1024;

export const ALLOWED_IMAGE_MIME_TYPES = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
];

export const ALLOWED_IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];
export const ALLOWED_IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp";
export const ALLOWED_IMAGE_LABEL = `JPEG, JPG, PNG, WebP (Max ${MAX_IMAGE_UPLOAD_MB} MB)`;

const ALLOWED_EXT_RE = /\.(jpe?g|png|webp)$/i;

export function formatImageSizeMB(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "0 MB";
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Validates an image File before client processing or upload.
 * @param {File | null | undefined} file
 * @returns {{ valid: boolean, error: string | null }}
 */
export function validateImageUploadFile(file) {
    if (!file) {
        return { valid: false, error: "No image file selected." };
    }

    if (typeof file.size !== "number" || file.size <= 0) {
        return {
            valid: false,
            error: "The selected image file is empty (0 bytes). Please choose a valid image.",
        };
    }

    const mime = (file.type || "").toLowerCase();
    const hasValidMime = ALLOWED_IMAGE_MIME_TYPES.includes(mime);
    const hasValidExt = ALLOWED_EXT_RE.test(file.name || "");

    if (!hasValidMime && !hasValidExt) {
        return {
            valid: false,
            error: "Unsupported image format. Please select a JPEG, JPG, PNG, or WebP image.",
        };
    }

    // If MIME is present and explicitly non-image or an unsupported image subtype (e.g. gif/svg/heic/video)
    if (mime && !hasValidMime) {
        return {
            valid: false,
            error: "Unsupported image format. Please select a JPEG, JPG, PNG, or WebP image.",
        };
    }

    if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
        return {
            valid: false,
            error: `Image "${file.name}" (${formatImageSizeMB(file.size)}) exceeds the maximum allowed size of ${MAX_IMAGE_UPLOAD_MB} MB. Please choose a smaller image.`,
        };
    }

    return { valid: true, error: null };
}
