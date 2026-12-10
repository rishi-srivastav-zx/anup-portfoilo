/**
 * Configuration and dynamic field schema for Curated Works & 3D Sketchbook Plates.
 */

import {
    MAX_IMAGE_UPLOAD_MB,
    MAX_IMAGE_UPLOAD_BYTES,
    ALLOWED_IMAGE_MIME_TYPES,
    ALLOWED_IMAGE_EXTENSIONS,
    ALLOWED_IMAGE_LABEL,
} from "@/config/imageUploadConfig";

export const MAX_PLATES = 10;
export const MAX_FILE_SIZE_BYTES = MAX_IMAGE_UPLOAD_BYTES;
export { MAX_IMAGE_UPLOAD_MB, ALLOWED_IMAGE_LABEL };
export const FALLBACK_PLATES_COUNT = 15;
export const MAX_DESCRIPTION_WORDS = 160;

export const ACCEPTED_EXTENSIONS = ALLOWED_IMAGE_EXTENSIONS;
export const ACCEPTED_MIME_TYPES = ALLOWED_IMAGE_MIME_TYPES;

const VIDEO_EXTENSION_RE = /\.(mp4|mov|avi|mkv|webm|m4v|wmv|flv|3gp|ogv|mpeg|mpg)$/i;
const IMAGE_EXTENSION_RE = /\.(png|jpe?g|webp|avif|gif|bmp|svg|heic|heif|tiff?|jfif|ico)$/i;

export function isVideoFile(file) {
    if (!file) return false;
    const mime = (file.type || "").toLowerCase();
    return mime.startsWith("video/") || VIDEO_EXTENSION_RE.test(file.name || "");
}

export function isPhotoFile(file) {
    if (!file || isVideoFile(file)) return false;
    const mime = (file.type || "").toLowerCase();
    if (mime.startsWith("image/")) return true;
    return IMAGE_EXTENSION_RE.test(file.name || "");
}

export function countWords(text) {
    const trimmed = String(text || "").trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
}

export function clampToMaxWords(text, maxWords = MAX_DESCRIPTION_WORDS) {
    const raw = String(text || "");
    const trimmed = raw.trim();
    if (!trimmed) return raw;
    const words = trimmed.split(/\s+/);
    if (words.length <= maxWords) return raw;
    return words.slice(0, maxWords).join(" ");
}

export const PLATE_FIELDS = {
    image: {
        key: "image",
        label: "Select Image",
        description: `Click or drop a photo (${ALLOWED_IMAGE_LABEL})`,
        required: true,
    },
    title: {
        key: "title",
        label: "Plate Title",
        placeholder: "e.g. Synchronized Asanas",
        required: true,
    },
    place: {
        key: "place",
        label: "Location / Place",
        placeholder: "e.g. Ganges Riverbank, Rishikesh",
        required: false,
    },
    description: {
        key: "description",
        label: "Description / Brief Notes",
        placeholder: "Brief artistic description of this plate...",
        required: false,
    },
};

