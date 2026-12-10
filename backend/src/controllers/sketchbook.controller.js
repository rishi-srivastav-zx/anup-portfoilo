import { performance } from "node:perf_hooks";
import * as sketchbookRepository from "../repositories/sketchbook.repository.js";
import {
    uploadMedia,
    deleteMedia,
    MAX_IMAGE_SIZE,
    MAX_IMAGE_SIZE_MB,
    ALLOWED_IMAGE_MIME_TYPES,
} from "../modules/image.service.js";
import { recordCacheStatus } from "../utils/performanceTracker.js";

const MAX_SKETCHBOOK_IMAGES = 10;
const MAX_DESCRIPTION_WORDS = 160;
const VIDEO_EXT_RE = /\.(mp4|mov|avi|mkv|webm|m4v|wmv|flv|3gp|ogv|mpeg|mpg)$/i;

const CC_PUBLIC_SKETCHBOOK = "public, s-maxage=60, stale-while-revalidate=600";
const CC_PRIVATE = "private, no-cache, no-store, must-revalidate";

// In-memory cache for public unauthenticated reads within the same instance
// Every upload, delete, and reorder calls invalidateSketchbookCache()
const CACHE_TTL_MS = 300_000;
const cache = new Map();

const getCached = (key, loader) => {
    const t0 = performance.now();
    const hit = cache.get(key);
    if (hit && hit.exp > Date.now()) {
        recordCacheStatus("HIT (In-Memory)", performance.now() - t0);
        return hit.promise;
    }
    if (hit) {
        cache.delete(key);
    }

    const promise = loader();
    recordCacheStatus("MISS (Database)", performance.now() - t0);
    cache.set(key, { promise, exp: Date.now() + CACHE_TTL_MS });
    promise.catch(() => {
        if (cache.get(key)?.promise === promise) cache.delete(key);
    });
    return promise;
};

export const invalidateSketchbookCache = () => cache.clear();

const countWords = (text = "") => {
    const trimmed = String(text).trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
};

export const handleGetSketchbookImages = async (req, res, next) => {
    try {
        const isAuthenticatedOrBypass = Boolean(
            req.headers.authorization || req.query?._t || req.query?.noCache
        );

        let images;
        if (isAuthenticatedOrBypass) {
            recordCacheStatus("BYPASS");
            res.setHeader("Cache-Control", CC_PRIVATE);
            images = await sketchbookRepository.getImages();
        } else {
            res.setHeader("Cache-Control", CC_PUBLIC_SKETCHBOOK);
            images = await getCached("sketchbook:list", () =>
                sketchbookRepository.getImages()
            );
        }

        return res.json({
            success: true,
            count: images.length,
            maxAllowed: MAX_SKETCHBOOK_IMAGES,
            data: images,
        });
    } catch (error) {
        next(error);
    }
};

export const handleUploadSketchbookImage = async (req, res, next) => {
    try {
        const file = req.file;
        if (!file) {
            return res.status(400).json({
                success: false,
                message: "Image file is required for upload.",
            });
        }

        if (!file.size || file.size <= 0) {
            return res.status(400).json({
                success: false,
                message: "Uploaded image file is empty (0 bytes).",
            });
        }

        const mime = (file.mimetype || "").toLowerCase();
        if (mime.startsWith("video/") || VIDEO_EXT_RE.test(file.originalname || "")) {
            return res.status(415).json({
                success: false,
                message: "Video files are not allowed. Only photo/image files can be uploaded.",
            });
        }

        if (!ALLOWED_IMAGE_MIME_TYPES.has(mime)) {
            return res.status(415).json({
                success: false,
                message: "Unsupported image format. Allowed formats: JPEG, JPG, PNG, WebP.",
            });
        }

        if (file.size > MAX_IMAGE_SIZE) {
            return res.status(413).json({
                success: false,
                message: `Image size exceeds the maximum allowed limit of ${MAX_IMAGE_SIZE_MB}MB.`,
            });
        }

        const description = req.body.description?.trim() || "";
        if (countWords(description) > MAX_DESCRIPTION_WORDS) {
            return res.status(400).json({
                success: false,
                message: `Description cannot exceed ${MAX_DESCRIPTION_WORDS} words.`,
            });
        }

        // Enforce maximum 10 images limit
        const currentCount = await sketchbookRepository.countImages();
        if (currentCount >= MAX_SKETCHBOOK_IMAGES) {
            return res.status(400).json({
                success: false,
                message: `Maximum limit of ${MAX_SKETCHBOOK_IMAGES} sketchbook images reached. Please delete an existing plate before adding a new one.`,
            });
        }

        // Convert to WebP and upload using ImageKit service module
        const uploadResult = await uploadMedia(file, "/portfolio/sketchbook", [
            "sketchbook",
            "curated-works",
            "infinite-pages",
        ]);

        const title = req.body.title?.trim() || file.originalname.replace(/\.[^/.]+$/, "") || "Untitled Plate";
        const place = req.body.place?.trim() || "";
        const sort_order = parseInt(req.body.sort_order, 10) || currentCount;

        const savedImage = await sketchbookRepository.createImage({
            title,
            place,
            description,
            image_url: uploadResult.url,
            thumbnail_url: uploadResult.thumbnailUrl || uploadResult.url,
            file_id: uploadResult.fileId,
            sort_order,
        });

        invalidateSketchbookCache();

        return res.status(201).json({
            success: true,
            message: "Image converted to WebP and added to Curated Works successfully.",
            data: savedImage,
        });
    } catch (error) {
        next(error);
    }
};

export const handleDeleteSketchbookImage = async (req, res, next) => {
    try {
        const { id } = req.params;
        const image = await sketchbookRepository.getImageById(id);

        if (!image) {
            return res.status(404).json({
                success: false,
                message: "Sketchbook image not found.",
            });
        }

        // Delete from ImageKit if fileId exists
        if (image.file_id) {
            try {
                await deleteMedia(image.file_id);
            } catch (ikError) {
                console.warn(`[ImageKit] Could not delete file ${image.file_id}:`, ikError.message);
            }
        }

        // Delete from PostgreSQL
        await sketchbookRepository.deleteImage(id);
        invalidateSketchbookCache();

        return res.json({
            success: true,
            message: "Sketchbook image deleted successfully.",
            data: { id },
        });
    } catch (error) {
        next(error);
    }
};

export const handleReorderSketchbookImages = async (req, res, next) => {
    try {
        const { orderedIds } = req.body;
        if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
            return res.status(400).json({
                success: false,
                message: "orderedIds array is required.",
            });
        }

        const reordered = await sketchbookRepository.reorderImages(orderedIds);
        invalidateSketchbookCache();
        return res.json({
            success: true,
            message: "Plates order updated successfully.",
            data: reordered,
        });
    } catch (error) {
        next(error);
    }
};

