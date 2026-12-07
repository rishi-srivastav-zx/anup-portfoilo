"use client";

import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from "react";
import { workProjectService } from "@/api";
import {
    getVideoMetadata,
    captureVideoFrame,
} from "@/app/utils/videoConverter";
import {
    compressVideoInBrowser,
    cancelActiveCompression,
} from "@/lib/videoCompressionEngine";
import { MAX_VIDEO_BYTES } from "../config/workProjectsConfig";

const WorkProjectsContext = createContext(null);

const ACCEPTED_VIDEO_MIME_PREFIXES = ["video/mp4", "video/webm", "video/quicktime", "video/x-matroska"];
const ACCEPTED_VIDEO_EXT_RE = /\.(mp4|webm|mov|mkv|m4v)$/i;

export function WorkProjectsProvider({ children }) {
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [uploadPhase, setUploadPhase] = useState("idle"); // idle | uploading_imagekit | saving_project
    const [uploadProgress, setUploadProgress] = useState(0);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    // Upload Form states
    const [title, setTitle] = useState("");
    const [floatingTag, setFloatingTag] = useState("FEATURED");
    const [customTag, setCustomTag] = useState("");
    const [stationName, setStationName] = useState("");
    const [client, setClient] = useState("");
    const [summary, setSummary] = useState("");
    const [seoTitle, setSeoTitle] = useState("");
    const [seoDescription, setSeoDescription] = useState("");
    const [keyword, setKeyword] = useState("Cinematography");
    const [camera, setCamera] = useState("ARRI LF");
    const [formatRatio, setFormatRatio] = useState("2.39:1");
    const [isFeatured, setIsFeatured] = useState(false);

    // Original Video & Thumbnail files
    const [selectedVideo, setSelectedVideo] = useState(null);
    const [videoPreviewUrl, setVideoPreviewUrl] = useState("");
    const [videoMetadata, setVideoMetadata] = useState(null);
    const [capturedThumbnailBlob, setCapturedThumbnailBlob] = useState(null);
    const [capturedThumbnailUrl, setCapturedThumbnailUrl] = useState("");
    const [customThumbnailFile, setCustomThumbnailFile] = useState(null);
    const [isCapturingFrame, setIsCapturingFrame] = useState(false);

    // Client-side FFmpeg.wasm Compression states
    const [compressionPreset, setCompressionPreset] = useState("balanced");
    const [removeAudio, setRemoveAudio] = useState(false);
    const [isCompressing, setIsCompressing] = useState(false);
    const [compressionPhase, setCompressionPhase] = useState("idle");
    const [compressionStatus, setCompressionStatus] = useState("");
    const [compressionProgress, setCompressionProgress] = useState(0);
    const [compressionResult, setCompressionResult] = useState(null);
    const [compressedPreviewUrl, setCompressedPreviewUrl] = useState("");
    const [uploadedAsset, setUploadedAsset] = useState(null);

    // Edit modal
    const [editingProject, setEditingProject] = useState(null);
    const [editSubmitting, setEditSubmitting] = useState(false);

    // Delete modal
    const [deletingProject, setDeletingProject] = useState(null);
    const [deleteSubmitting, setDeleteSubmitting] = useState(false);

    // Playing preview ID
    const [playingId, setPlayingId] = useState(null);

    const fileInputRef = useRef(null);
    const abortControllerRef = useRef(null);

    // Keep track of active object URLs for reliable revocation
    const objectUrlsRef = useRef({
        original: "",
        compressed: "",
        thumbnail: "",
    });

    const revokeUrl = (key) => {
        const url = objectUrlsRef.current[key];
        if (url) {
            URL.revokeObjectURL(url);
            objectUrlsRef.current[key] = "";
        }
    };

    useEffect(() => {
        return () => {
            revokeUrl("original");
            revokeUrl("compressed");
            revokeUrl("thumbnail");
        };
    }, []);

    // API Call: Fetch Projects
    const fetchProjects = useCallback(async () => {
        setLoading(true);
        setErrorMsg("");
        try {
            const res = await workProjectService.getProjects({ noCache: true });
            if (res?.success) {
                setProjects(res.data || []);
            } else if (Array.isArray(res)) {
                setProjects(res);
            }
        } catch (err) {
            console.error("[WorkProjectsProvider] Failed to fetch projects:", err);
            setErrorMsg(err?.message || "Failed to load projects.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchProjects();
    }, [fetchProjects]);

    const resetCompressionState = useCallback(() => {
        revokeUrl("compressed");
        setCompressedPreviewUrl("");
        setCompressionResult(null);
        setCompressionPhase("idle");
        setCompressionStatus("");
        setCompressionProgress(0);
        setUploadedAsset(null);
    }, []);

    // Core Video File Handler (used by both input and drag-and-drop)
    const handleVideoFile = async (file) => {
        if (!file) return;

        const mime = (file.type || "").toLowerCase();
        const isSupportedMime = ACCEPTED_VIDEO_MIME_PREFIXES.some((m) => mime.startsWith(m));
        const isSupportedExt = ACCEPTED_VIDEO_EXT_RE.test(file.name || "");

        if (!isSupportedMime && !isSupportedExt) {
            setErrorMsg("Unsupported video format. Please select an MP4, MOV, WebM, or MKV file.");
            return;
        }

        if (file.size > MAX_VIDEO_BYTES) {
            setErrorMsg(
                `Video file (${(file.size / (1024 * 1024)).toFixed(1)} MB) exceeds the 150 MB limit.`
            );
            return;
        }

        setErrorMsg("");
        setSuccessMsg("");
        resetCompressionState();
        revokeUrl("original");
        revokeUrl("thumbnail");

        setSelectedVideo(file);
        const objectUrl = URL.createObjectURL(file);
        objectUrlsRef.current.original = objectUrl;
        setVideoPreviewUrl(objectUrl);

        try {
            const meta = await getVideoMetadata(file);
            setVideoMetadata(meta);
        } catch (err) {
            console.warn("Could not read video metadata:", err);
            setVideoMetadata({
                duration: 0,
                width: 0,
                height: 0,
                aspectRatio: 16 / 9,
                resolution: "Unknown",
                size: file.size,
                estimatedBitrateBps: null,
            });
        }

        setIsCapturingFrame(true);
        try {
            const frameBlob = await captureVideoFrame(file, { timestampSeconds: 1.0 });
            setCapturedThumbnailBlob(frameBlob);
            const thumbUrl = URL.createObjectURL(frameBlob);
            objectUrlsRef.current.thumbnail = thumbUrl;
            setCapturedThumbnailUrl(thumbUrl);
        } catch (err) {
            console.warn("Auto-frame capture failed:", err);
        } finally {
            setIsCapturingFrame(false);
        }

        if (!title) {
            const cleanName = file.name
                .replace(/\.[^/.]+$/, "")
                .replace(/[_-]/g, " ")
                .replace(/\b\w/g, (c) => c.toUpperCase());
            setTitle(cleanName);
        }
    };

    const handleVideoSelect = async (e) => {
        const file = e.target.files?.[0];
        await handleVideoFile(file);
    };

    const clearSelectedVideo = () => {
        if (isCompressing) {
            handleCancelCompression();
        }
        revokeUrl("original");
        revokeUrl("compressed");
        revokeUrl("thumbnail");
        setSelectedVideo(null);
        setVideoPreviewUrl("");
        setVideoMetadata(null);
        setCapturedThumbnailBlob(null);
        setCapturedThumbnailUrl("");
        setCustomThumbnailFile(null);
        resetCompressionState();
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    // Compress selected video in-browser via FFmpeg.wasm
    const handleCompressVideo = async (overridePreset, overrideRemoveAudio) => {
        if (!selectedVideo) {
            setErrorMsg("Please select a video file first.");
            return null;
        }
        if (isCompressing) return null;

        const chosenPreset = overridePreset || compressionPreset;
        const chosenRemoveAudio =
            typeof overrideRemoveAudio === "boolean" ? overrideRemoveAudio : removeAudio;

        setErrorMsg("");
        setSuccessMsg("");
        resetCompressionState();
        setIsCompressing(true);
        setCompressionPhase("initializing");
        setCompressionStatus("Initializing FFmpeg.wasm Web Worker...");
        setCompressionProgress(0);

        const controller = new AbortController();
        abortControllerRef.current = controller;

        try {
            const result = await compressVideoInBrowser(
                selectedVideo,
                {
                    preset: chosenPreset,
                    removeAudio: chosenRemoveAudio,
                },
                {
                    signal: controller.signal,
                    onPhaseChange: (phase, msg) => {
                        setCompressionPhase(phase);
                        setCompressionStatus(msg);
                    },
                    onProgress: (pct) => {
                        setCompressionProgress(pct);
                    },
                }
            );

            setCompressionResult(result);
            const compUrl = URL.createObjectURL(result.file);
            objectUrlsRef.current.compressed = compUrl;
            setCompressedPreviewUrl(compUrl);
            return result;
        } catch (err) {
            if (err?.name === "AbortError") {
                setErrorMsg("Video compression was cancelled.");
            } else {
                setErrorMsg(err?.message || "Video compression failed.");
            }
            return null;
        } finally {
            setIsCompressing(false);
            abortControllerRef.current = null;
        }
    };

    const handleCancelCompression = () => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }
        cancelActiveCompression();
        setIsCompressing(false);
        setCompressionPhase("cancelled");
        setCompressionStatus("Compression cancelled.");
    };

    // Change preset/audio invalidates previous compressed output so user sees accurate state
    const handlePresetChange = (nextPreset) => {
        setCompressionPreset(nextPreset);
        if (compressionResult) {
            resetCompressionState();
        }
    };

    const handleRemoveAudioChange = (nextVal) => {
        setRemoveAudio(nextVal);
        if (compressionResult) {
            resetCompressionState();
        }
    };

    // API Call: Compress (if needed) -> Direct ImageKit Upload -> Save Metadata in PostgreSQL
    const handleSubmitProject = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setErrorMsg("");
        setSuccessMsg("");

        if (!selectedVideo) {
            setErrorMsg("Please select a video file.");
            return;
        }
        if (!title.trim()) {
            setErrorMsg("Please enter a project title.");
            return;
        }

        const chosenTag = customTag.trim() || floatingTag;
        setSubmitting(true);
        setUploadProgress(0);

        try {
            // 1. Ensure compressed video exists (do not re-compress if already compressed or retrying)
            let activeResult = compressionResult;
            if (!activeResult) {
                activeResult = await handleCompressVideo();
                if (!activeResult) {
                    setSubmitting(false);
                    return;
                }
            }

            // 2. Direct upload to ImageKit (skip if already uploaded on a previous failed DB attempt)
            let asset = uploadedAsset;
            if (!asset) {
                setUploadPhase("uploading_imagekit");
                let authRes;
                try {
                    authRes = await workProjectService.getUploadAuth();
                } catch (authErr) {
                    throw new Error(
                        authErr?.response?.data?.message ||
                            "Failed to obtain ImageKit upload signature from backend."
                    );
                }

                if (!authRes?.success || !authRes?.data?.signature) {
                    throw new Error("Invalid ImageKit authentication response.");
                }

                const ikResponse = await workProjectService.uploadVideoToImageKit(
                    activeResult.file,
                    authRes.data,
                    (evt) => {
                        if (evt.total) {
                            const pct = Math.round((evt.loaded * 100) / evt.total);
                            setUploadProgress(pct);
                        }
                    }
                );

                if (!ikResponse?.url || !ikResponse?.fileId) {
                    throw new Error("ImageKit upload did not return a valid URL and fileId.");
                }

                asset = {
                    url: ikResponse.url,
                    fileId: ikResponse.fileId,
                    name: ikResponse.name || activeResult.file.name,
                    size: ikResponse.size || activeResult.file.size,
                };
                setUploadedAsset(asset);
            }

            // 3. Send only ImageKit URL, file_id, metadata & optional thumbnail to backend
            setUploadPhase("saving_project");
            const formData = new FormData();
            formData.append("video_url", asset.url);
            formData.append("file_id", asset.fileId);
            formData.append("video_name", asset.name);
            formData.append("video_size", String(asset.size));
            formData.append("video_mime_type", activeResult.file.type || "video/mp4");
            formData.append("original_size", String(activeResult.originalSize));
            formData.append("compressed_size", String(activeResult.outputSize));
            formData.append("compression_preset", activeResult.strategy.presetId);

            formData.append("title", title.trim());
            formData.append("floating_tag", chosenTag);
            if (stationName.trim()) formData.append("station_name", stationName.trim());
            if (client.trim()) formData.append("client", client.trim());
            if (summary.trim()) formData.append("summary", summary.trim());
            if (seoTitle.trim()) formData.append("seo_title", seoTitle.trim());
            if (seoDescription.trim()) formData.append("seo_description", seoDescription.trim());
            if (keyword.trim()) formData.append("keyword", keyword.trim());
            formData.append("camera", camera.trim() || "ARRI LF");
            formData.append("format_ratio", formatRatio);
            formData.append("is_featured", String(isFeatured));

            if (customThumbnailFile) {
                formData.append("thumbnail", customThumbnailFile);
            } else if (capturedThumbnailBlob) {
                formData.append(
                    "thumbnail",
                    capturedThumbnailBlob,
                    `${title.trim().replace(/\s+/g, "-")}-thumb.jpg`
                );
            }

            const res = await workProjectService.createProject(formData);

            if (res?.success) {
                setSuccessMsg(`Project "${title}" compressed, uploaded to ImageKit & published!`);
                clearSelectedVideo();
                setTitle("");
                setClient("");
                setSummary("");
                setStationName("");
                setCustomTag("");
                setSeoTitle("");
                setSeoDescription("");
                setIsFeatured(false);
                await fetchProjects();
                setTimeout(() => setSuccessMsg(""), 5000);
            }
        } catch (err) {
            console.error("[WorkProjectsProvider] Upload error:", err);
            setErrorMsg(
                err?.response?.data?.message ||
                    err?.message ||
                    "Failed to upload project. Compressed video has been preserved for retry."
            );
        } finally {
            setSubmitting(false);
            setUploadPhase("idle");
            setUploadProgress(0);
        }
    };

    // API Call: Update Project
    const handleUpdateProject = async (id, updatedData) => {
        setEditSubmitting(true);
        try {
            const res = await workProjectService.updateProject(id, updatedData);
            if (res?.success) {
                setEditingProject(null);
                setSuccessMsg("Project updated successfully.");
                await fetchProjects();
                setTimeout(() => setSuccessMsg(""), 3000);
            }
        } catch (err) {
            console.error("[WorkProjectsProvider] Update error:", err);
            alert(err?.response?.data?.message || "Failed to update project.");
        } finally {
            setEditSubmitting(false);
        }
    };

    // API Call: Delete Project
    const handleDeleteProject = async (id) => {
        setDeleteSubmitting(true);
        try {
            const res = await workProjectService.deleteProject(id);
            if (res?.success) {
                setDeletingProject(null);
                setSuccessMsg("Project deleted.");
                await fetchProjects();
                setTimeout(() => setSuccessMsg(""), 3000);
            }
        } catch (err) {
            console.error("[WorkProjectsProvider] Delete error:", err);
            alert(err?.response?.data?.message || "Failed to delete project.");
        } finally {
            setDeleteSubmitting(false);
        }
    };

    // API Call: Reorder Projects
    const handleMoveProject = async (index, direction) => {
        const targetIndex = direction === "up" ? index - 1 : index + 1;
        if (targetIndex < 0 || targetIndex >= projects.length) return;

        const next = [...projects];
        const temp = next[index];
        next[index] = next[targetIndex];
        next[targetIndex] = temp;
        setProjects(next);

        try {
            const orderedIds = next.map((p) => p.id);
            await workProjectService.reorderProjects(orderedIds);
        } catch (err) {
            console.error("[WorkProjectsProvider] Reorder error:", err);
            fetchProjects();
        }
    };

    const handleRefresh = () => fetchProjects();

    const value = {
        // State
        projects,
        loading,
        submitting,
        uploadPhase,
        uploadProgress,
        errorMsg,
        successMsg,
        title,
        floatingTag,
        customTag,
        stationName,
        client,
        summary,
        seoTitle,
        seoDescription,
        keyword,
        camera,
        formatRatio,
        isFeatured,
        selectedVideo,
        videoPreviewUrl,
        videoMetadata,
        capturedThumbnailBlob,
        capturedThumbnailUrl,
        customThumbnailFile,
        isCapturingFrame,
        compressionPreset,
        removeAudio,
        isCompressing,
        compressionPhase,
        compressionStatus,
        compressionProgress,
        compressionResult,
        compressedPreviewUrl,
        uploadedAsset,
        editingProject,
        editSubmitting,
        deletingProject,
        deleteSubmitting,
        playingId,
        fileInputRef,

        // Setters / Handlers
        setTitle,
        setFloatingTag,
        setCustomTag,
        setStationName,
        setClient,
        setSummary,
        setSeoTitle,
        setSeoDescription,
        setKeyword,
        setCamera,
        setFormatRatio,
        setIsFeatured,
        setCustomThumbnailFile,
        setEditingProject,
        setDeletingProject,
        setPlayingId,
        handleVideoFile,
        handleVideoSelect,
        clearSelectedVideo,
        handleCompressVideo,
        handleCancelCompression,
        handlePresetChange,
        handleRemoveAudioChange,
        handleSubmitProject,
        handleUpdateProject,
        handleDeleteProject,
        handleMoveProject,
        handleRefresh,
    };

    return (
        <WorkProjectsContext.Provider value={value}>
            {children}
        </WorkProjectsContext.Provider>
    );
}

export function useWorkProjects() {
    const context = useContext(WorkProjectsContext);
    if (!context) {
        throw new Error("useWorkProjects must be used within a WorkProjectsProvider");
    }
    return context;
}
