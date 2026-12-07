import * as workProjectRepository from "../repositories/workProject.repository.js";
import {
    uploadMedia,
    deleteMedia,
    getImageKitAuthParams,
    verifyImageKitAsset,
    MediaUploadError,
} from "../modules/image.service.js";

const WORK_VIDEO_FOLDER = "/portfolio/work-videos";
const WORK_THUMBNAIL_FOLDER = "/portfolio/work-thumbnails";

const CC_PUBLIC_WORK = "public, s-maxage=60, stale-while-revalidate=300";
const CC_PRIVATE = "private, no-cache, no-store, must-revalidate";
const CACHE_TTL_MS = 60_000;
const workProjectsCache = new Map();

const getCachedWorkProjects = (key, loader) => {
    const hit = workProjectsCache.get(key);
    if (hit && hit.exp > Date.now()) {
        return hit.promise;
    }
    const promise = loader();
    workProjectsCache.set(key, { promise, exp: Date.now() + CACHE_TTL_MS });
    promise.catch(() => {
        if (workProjectsCache.get(key)?.promise === promise) {
            workProjectsCache.delete(key);
        }
    });
    return promise;
};

export const invalidateWorkProjectsCache = () => workProjectsCache.clear();

const cleanupInBackground = (fileId) => {
    if (!fileId) return;
    deleteMedia(fileId).catch((err) => {
        console.warn("[WorkProject] Background ImageKit cleanup failed:", err?.message);
    });
};

export const handleGetUploadAuth = async (req, res, next) => {
    try {
        const auth = getImageKitAuthParams(WORK_VIDEO_FOLDER);
        return res.json({
            success: true,
            data: auth,
        });
    } catch (error) {
        if (error instanceof MediaUploadError) {
            return res.status(error.status || 500).json({
                success: false,
                message: error.message,
            });
        }
        next(error);
    }
};

export const handleGetWorkProjects = async (req, res, next) => {
    try {
        const isAuthenticatedOrBypass = Boolean(
            req.headers.authorization || req.query?._t || req.query?.noCache
        );

        let projects;
        if (isAuthenticatedOrBypass) {
            res.setHeader("Cache-Control", CC_PRIVATE);
            projects = await workProjectRepository.getWorkProjects();
        } else {
            res.setHeader("Cache-Control", CC_PUBLIC_WORK);
            projects = await getCachedWorkProjects("work-projects:list", () =>
                workProjectRepository.getWorkProjects()
            );
        }

        return res.json({
            success: true,
            count: projects.length,
            data: projects,
        });
    } catch (error) {
        next(error);
    }
};

export const handleGetWorkProjectById = async (req, res, next) => {
    try {
        const { id } = req.params;
        const isAuthenticatedOrBypass = Boolean(
            req.headers.authorization || req.query?._t || req.query?.noCache
        );

        let project;
        if (isAuthenticatedOrBypass) {
            res.setHeader("Cache-Control", CC_PRIVATE);
            project = await workProjectRepository.getWorkProjectById(id);
        } else {
            res.setHeader("Cache-Control", CC_PUBLIC_WORK);
            project = await getCachedWorkProjects(`work-projects:id:${id}`, () =>
                workProjectRepository.getWorkProjectById(id)
            );
        }

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Work project not found.",
            });
        }
        return res.json({
            success: true,
            data: project,
        });
    } catch (error) {
        next(error);
    }
};

export const handleCreateWorkProject = async (req, res, next) => {
    let thumbFileId = null;
    let verifiedNewVideoFileId = null;
    const submittedFileId = req.body.file_id?.trim() || "";
    const submittedVideoUrl = req.body.video_url?.trim() || "";

    try {
        const thumbnailFile = req.files?.thumbnail?.[0];

        if (!submittedFileId || !submittedVideoUrl) {
            return res.status(400).json({
                success: false,
                message: "Direct ImageKit upload metadata (video_url and file_id) is required.",
            });
        }

        // Prevent claiming a file_id that already belongs to another work project
        const existingOwner = await workProjectRepository.getWorkProjectByFileId(submittedFileId);
        if (existingOwner) {
            return res.status(409).json({
                success: false,
                message: "This ImageKit file ID is already associated with another project.",
            });
        }

        // Verify asset ownership, folder restriction, size, MIME, and authoritative URL from ImageKit
        const verifiedVideo = await verifyImageKitAsset({
            fileId: submittedFileId,
            url: submittedVideoUrl,
            expectedFolder: WORK_VIDEO_FOLDER,
            requireVideo: true,
        });
        verifiedNewVideoFileId = verifiedVideo.fileId;

        // Upload Thumbnail if provided
        let thumbnailUrl = req.body.thumbnail_url?.trim() || "";
        if (thumbnailFile) {
            const thumbUpload = await uploadMedia(thumbnailFile, WORK_THUMBNAIL_FOLDER, [
                "work-project",
                "thumbnail",
            ]);
            thumbnailUrl = thumbUpload.url;
            thumbFileId = thumbUpload.fileId;
        }

        const title = req.body.title?.trim() || "Untitled Project";
        const station_name = req.body.station_name?.trim() || "";
        const floating_tag = req.body.floating_tag?.trim() || "FEATURED";
        const client = req.body.client?.trim() || "";
        const summary = req.body.summary?.trim() || "";
        const seo_title = req.body.seo_title?.trim() || title;
        const seo_description = req.body.seo_description?.trim() || summary;
        const video_mov_url = req.body.video_mov_url?.trim() || "";
        const keyword = req.body.keyword?.trim() || "Cinematography";
        const camera = req.body.camera?.trim() || "ARRI LF";
        const lens = req.body.lens?.trim() || "ANAMORPHIC";
        const format_ratio = req.body.format_ratio?.trim() || "2.39:1";
        const sort_order = parseInt(req.body.sort_order, 10) || 0;
        const is_featured = req.body.is_featured === "true" || req.body.is_featured === true;

        const newProject = await workProjectRepository.createWorkProject({
            title,
            station_name,
            floating_tag,
            client,
            summary,
            seo_title,
            seo_description,
            video_url: verifiedVideo.url,
            video_mov_url,
            thumbnail_url: thumbnailUrl,
            file_id: verifiedVideo.fileId,
            keyword,
            camera,
            lens,
            format_ratio,
            sort_order,
            is_featured,
        });

        invalidateWorkProjectsCache();

        return res.status(201).json({
            success: true,
            message: "Work project created successfully.",
            data: newProject,
        });
    } catch (error) {
        // Rollback newly uploaded thumbnail and newly verified video only if DB write failed
        cleanupInBackground(thumbFileId);
        if (!(error instanceof MediaUploadError) && verifiedNewVideoFileId) {
            cleanupInBackground(verifiedNewVideoFileId);
        }
        if (error instanceof MediaUploadError) {
            return res.status(error.status || 400).json({
                success: false,
                message: error.message,
            });
        }
        next(error);
    }
};

export const handleUpdateWorkProject = async (req, res, next) => {
    let newThumbFileId = null;
    let verifiedNewVideoFileId = null;
    try {
        const { id } = req.params;
        const existing = await workProjectRepository.getWorkProjectById(id);
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Work project not found.",
            });
        }

        const updateData = { ...req.body };
        let replacedOldVideoFileId = null;

        // Verify replacement video if a new file_id + video_url were provided
        if (
            req.body.file_id &&
            req.body.video_url &&
            req.body.file_id !== existing.file_id
        ) {
            const candidateFileId = req.body.file_id.trim();
            const existingOwner = await workProjectRepository.getWorkProjectByFileId(candidateFileId);
            if (existingOwner && existingOwner.id !== id) {
                return res.status(409).json({
                    success: false,
                    message: "This ImageKit file ID is already associated with another project.",
                });
            }

            const verifiedVideo = await verifyImageKitAsset({
                fileId: candidateFileId,
                url: req.body.video_url.trim(),
                expectedFolder: WORK_VIDEO_FOLDER,
                requireVideo: true,
            });
            verifiedNewVideoFileId = verifiedVideo.fileId;
            updateData.video_url = verifiedVideo.url;
            updateData.file_id = verifiedVideo.fileId;
            if (existing.file_id) {
                replacedOldVideoFileId = existing.file_id;
            }
        }

        // Handle new thumbnail if provided
        const thumbnailFile = req.files?.thumbnail?.[0];
        if (thumbnailFile) {
            const thumbUpload = await uploadMedia(thumbnailFile, WORK_THUMBNAIL_FOLDER, [
                "work-project",
                "thumbnail",
            ]);
            updateData.thumbnail_url = thumbUpload.url;
            newThumbFileId = thumbUpload.fileId;
        }

        if (updateData.is_featured !== undefined) {
            updateData.is_featured =
                updateData.is_featured === "true" || updateData.is_featured === true;
        }

        const updated = await workProjectRepository.updateWorkProject(id, updateData);
        invalidateWorkProjectsCache();

        // Clean up old ImageKit video asset ONLY after DB update succeeds
        if (replacedOldVideoFileId) {
            cleanupInBackground(replacedOldVideoFileId);
        }

        return res.json({
            success: true,
            message: "Work project updated successfully.",
            data: updated,
        });
    } catch (error) {
        // Preserve existing old video; clean up only newly uploaded assets if DB update failed
        cleanupInBackground(newThumbFileId);
        if (!(error instanceof MediaUploadError) && verifiedNewVideoFileId) {
            cleanupInBackground(verifiedNewVideoFileId);
        }
        if (error instanceof MediaUploadError) {
            return res.status(error.status || 400).json({
                success: false,
                message: error.message,
            });
        }
        next(error);
    }
};

export const handleDeleteWorkProject = async (req, res, next) => {
    try {
        const { id } = req.params;
        const deleted = await workProjectRepository.deleteWorkProject(id);
        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: "Work project not found or already deleted.",
            });
        }

        invalidateWorkProjectsCache();

        if (deleted.file_id) {
            try {
                await deleteMedia(deleted.file_id);
            } catch (mediaErr) {
                console.warn("[WorkProject] Could not delete video from ImageKit:", mediaErr?.message);
            }
        }

        return res.json({
            success: true,
            message: "Work project deleted successfully.",
            data: deleted,
        });
    } catch (error) {
        next(error);
    }
};

export const handleReorderWorkProjects = async (req, res, next) => {
    try {
        const { orderedIds } = req.body;
        if (!Array.isArray(orderedIds)) {
            return res.status(400).json({
                success: false,
                message: "orderedIds array is required.",
            });
        }
        const updatedList = await workProjectRepository.reorderWorkProjects(orderedIds);
        invalidateWorkProjectsCache();
        return res.json({
            success: true,
            message: "Work projects reordered successfully.",
            data: updatedList,
        });
    } catch (error) {
        next(error);
    }
};

