"use client";

import React, { useState } from "react";
import {
    Video,
    UploadCloud,
    X,
    CheckCircle2,
    AlertCircle,
    Plus,
    Cpu,
    VolumeX,
    ArrowRight,
    Ban,
} from "lucide-react";
import {
    DEFAULT_FLOATING_TAGS,
    RATIO_OPTIONS,
    WORK_PROJECT_FIELDS,
} from "../config/workProjectsConfig";
import { COMPRESSION_PRESETS } from "@/lib/videoCompressionEngine";
import { useWorkProjects } from "../provider/WorkProjectsProvider";
import CameraCombobox from "./CameraCombobox";

function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
    const mb = bytes / (1024 * 1024);
    if (mb >= 1) return `${mb.toFixed(1)} MB`;
    const kb = bytes / 1024;
    return `${kb.toFixed(0)} KB`;
}

export default function WorkProjectsUploadForm() {
    const [isDragging, setIsDragging] = useState(false);

    const {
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
        camera,
        formatRatio,
        isFeatured,
        selectedVideo,
        videoPreviewUrl,
        videoMetadata,
        capturedThumbnailUrl,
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
        fileInputRef,
        setTitle,
        setFloatingTag,
        setCustomTag,
        setStationName,
        setClient,
        setSummary,
        setCamera,
        setFormatRatio,
        handleVideoFile,
        handleVideoSelect,
        clearSelectedVideo,
        handleCompressVideo,
        handleCancelCompression,
        handlePresetChange,
        handleRemoveAudioChange,
        handleSubmitProject,
    } = useWorkProjects();

    const busy = submitting || isCompressing;

    const handleDragOver = (e) => {
        e.preventDefault();
        if (!busy) setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = async (e) => {
        e.preventDefault();
        setIsDragging(false);
        if (busy) return;
        const file = e.dataTransfer?.files?.[0];
        if (file) await handleVideoFile(file);
    };

    return (
        <div className="p-5 rounded-2xl bg-[#F4EDE4] border border-[#D6CDC2] space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-[#D6CDC2]/60 pb-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#14100E]">
                    <UploadCloud className="w-4 h-4 text-[#8C8278]" />
                    <span>Upload &amp; Compress Video Project</span>
                </div>
                <span className="text-[10px] font-mono text-[#8C8278]">
                    Max 150MB • Browser H.264/MP4 • Direct ImageKit
                </span>
            </div>

            {errorMsg && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-center gap-2 text-xs text-red-700">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                    <span>{errorMsg}</span>
                </div>
            )}

            {successMsg && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                    <span>{successMsg}</span>
                </div>
            )}

            {/* Compression Progress */}
            {isCompressing && (
                <div className="space-y-2 p-3.5 rounded-xl bg-[#EAE2D7] border border-[#D6CDC2]">
                    <div className="flex items-center justify-between text-xs font-mono text-[#14100E]">
                        <span className="flex items-center gap-2">
                            <Cpu className="w-3.5 h-3.5 animate-pulse" />
                            <span>
                                {compressionPhase === "initializing"
                                    ? "Initializing FFmpeg..."
                                    : compressionPhase === "analyzing"
                                    ? "Analyzing video..."
                                    : compressionStatus || "Compressing video..."}
                            </span>
                        </span>
                        <div className="flex items-center gap-2">
                            <span>{compressionProgress}%</span>
                            <button
                                type="button"
                                onClick={handleCancelCompression}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-600/10 text-red-700 hover:bg-red-600/20 text-[10px] font-semibold"
                            >
                                <Ban className="w-3 h-3" />
                                Cancel
                            </button>
                        </div>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#D6CDC2] overflow-hidden">
                        <div
                            className="h-full bg-[#14100E] transition-all duration-200"
                            style={{ width: `${compressionProgress}%` }}
                        />
                    </div>
                </div>
            )}

            {/* Upload Progress (ImageKit & Backend Save) */}
            {submitting && !isCompressing && (
                <div className="space-y-1.5 p-3 rounded-xl bg-[#EAE2D7] border border-[#D6CDC2]">
                    <div className="flex justify-between text-xs font-mono text-[#14100E]">
                        <span>
                            {uploadPhase === "uploading_imagekit"
                                ? "Uploading to ImageKit..."
                                : uploadPhase === "saving_project"
                                ? "Saving project..."
                                : "Processing..."}
                        </span>
                        <span>
                            {uploadPhase === "uploading_imagekit" ? `${uploadProgress}%` : "100%"}
                        </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#D6CDC2] overflow-hidden">
                        <div
                            className="h-full bg-[#14100E] transition-all duration-200"
                            style={{
                                width: `${
                                    uploadPhase === "uploading_imagekit" ? uploadProgress : 100
                                }%`,
                            }}
                        />
                    </div>
                </div>
            )}

            <form onSubmit={handleSubmitProject} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                    {/* Left: Video Dropzone, Compression & Previews */}
                    <div className="md:col-span-5 space-y-3">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="video/mp4,video/webm,video/quicktime,video/x-matroska"
                            onChange={handleVideoSelect}
                            className="hidden"
                            id="video-file-upload"
                            disabled={busy}
                        />

                        {videoPreviewUrl ? (
                            <div className="space-y-2">
                                <div className="relative rounded-xl border border-[#D6CDC2] bg-[#14100E] overflow-hidden aspect-video flex items-center justify-center group">
                                    <video
                                        key={compressedPreviewUrl || videoPreviewUrl}
                                        src={compressedPreviewUrl || videoPreviewUrl}
                                        className="w-full h-full object-contain"
                                        controls
                                    />
                                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/70 text-[#F4EDE4] text-[10px] font-mono">
                                        {compressedPreviewUrl ? "Compressed MP4 Preview" : "Original Video"}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={clearSelectedVideo}
                                        disabled={submitting}
                                        className="absolute top-2 right-2 p-1 rounded-full bg-[#14100E]/80 text-[#F4EDE4] hover:bg-red-600 transition-colors"
                                        title="Remove video"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                    </button>
                                </div>

                                {/* Original Video Metadata Chip */}
                                {videoMetadata && (
                                    <div className="p-2.5 rounded-lg bg-[#EAE2D7] border border-[#D6CDC2] text-[11px] font-mono text-[#6B625A] flex items-center justify-between">
                                        <span>{videoMetadata.resolution || "Unknown"}</span>
                                        <span>
                                            {videoMetadata.duration
                                                ? `${Math.round(videoMetadata.duration)}s`
                                                : "0s"}
                                        </span>
                                        <span>{formatBytes(videoMetadata.size || selectedVideo?.size)}</span>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <label
                                htmlFor="video-file-upload"
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={handleDrop}
                                className={`w-full aspect-video rounded-xl border-2 border-dashed flex flex-col items-center justify-center p-4 text-center cursor-pointer transition-colors ${
                                    isDragging
                                        ? "border-[#14100E] bg-[#EAE2D7]"
                                        : "border-[#D6CDC2] hover:border-[#14100E] bg-[#EAE2D7]/40 hover:bg-[#EAE2D7]"
                                }`}
                            >
                                <div className="p-3 rounded-full bg-[#D6CDC2]/50 text-[#8C8278] mb-2">
                                    <Video className="w-7 h-7" />
                                </div>
                                <span className="text-xs font-semibold text-[#14100E]">
                                    Drag &amp; drop or click to select video
                                </span>
                                <span className="text-[10px] text-[#8C8278] font-mono mt-1">
                                    Up to 150MB • MP4 / MOV / WebM / MKV
                                </span>
                            </label>
                        )}

                        {/* Compression Settings & Action */}
                        {selectedVideo && (
                            <div className="p-3 rounded-xl bg-[#EAE2D7] border border-[#D6CDC2] space-y-2.5">
                                <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-mono uppercase text-[#6B625A] font-semibold">
                                        Compression Preset (H.264 MP4)
                                    </span>
                                    <label className="inline-flex items-center gap-1 text-[10px] font-mono text-[#6B625A] cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={removeAudio}
                                            onChange={(e) => handleRemoveAudioChange(e.target.checked)}
                                            disabled={busy}
                                            className="rounded border-[#D6CDC2]"
                                        />
                                        <VolumeX className="w-3 h-3" />
                                        <span>Mute audio</span>
                                    </label>
                                </div>

                                <div className="grid grid-cols-2 gap-1.5">
                                    {Object.values(COMPRESSION_PRESETS).map((preset) => {
                                        const active = compressionPreset === preset.id;
                                        return (
                                            <button
                                                key={preset.id}
                                                type="button"
                                                disabled={busy}
                                                onClick={() => handlePresetChange(preset.id)}
                                                className={`p-2 rounded-lg border text-left transition-colors ${
                                                    active
                                                        ? "bg-[#14100E] text-[#F4EDE4] border-[#14100E]"
                                                        : "bg-[#F4EDE4] text-[#14100E] border-[#D6CDC2] hover:border-[#14100E]"
                                                }`}
                                            >
                                                <div className="text-[11px] font-semibold">
                                                    {preset.label}
                                                </div>
                                                <div
                                                    className={`text-[9px] font-mono mt-0.5 ${
                                                        active ? "text-[#D6CDC2]" : "text-[#8C8278]"
                                                    }`}
                                                >
                                                    {preset.shortDesc}
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>

                                {!compressionResult ? (
                                    <button
                                        type="button"
                                        onClick={() => handleCompressVideo()}
                                        disabled={busy}
                                        className="w-full py-2 rounded-lg bg-[#14100E] hover:bg-[#2A2420] text-[#F4EDE4] text-xs font-mono uppercase tracking-wider font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40"
                                    >
                                        <Cpu className="w-3.5 h-3.5" />
                                        <span>
                                            {isCompressing ? "Compressing..." : "Compress Video"}
                                        </span>
                                    </button>
                                ) : (
                                    /* Before & After Comparison */
                                    <div className="p-2.5 rounded-lg bg-[#F4EDE4] border border-[#D6CDC2] space-y-1.5 text-[11px] font-mono">
                                        <div className="flex items-center justify-between text-[#6B625A]">
                                            <span>Original Video:</span>
                                            <span className="font-semibold text-[#14100E]">
                                                {formatBytes(compressionResult.originalSize)}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between text-[#6B625A]">
                                            <span>Compressed Video:</span>
                                            <span className="font-semibold text-[#14100E]">
                                                {formatBytes(compressionResult.outputSize)}
                                            </span>
                                        </div>
                                        <div className="pt-1 border-t border-[#D6CDC2] flex items-center justify-between">
                                            <span className="text-[#6B625A]">Space Saved:</span>
                                            <span
                                                className={`font-bold ${
                                                    compressionResult.spaceSavedPercent > 0
                                                        ? "text-emerald-700"
                                                        : "text-amber-700"
                                                }`}
                                            >
                                                {compressionResult.keptOriginal
                                                    ? "0% (Original kept)"
                                                    : `${compressionResult.spaceSavedPercent}% (${formatBytes(
                                                          compressionResult.spaceSavedBytes
                                                      )})`}
                                            </span>
                                        </div>
                                        {compressionResult.fallbackReason && (
                                            <p className="text-[10px] text-amber-700 font-sans pt-0.5">
                                                {compressionResult.fallbackReason}
                                            </p>
                                        )}
                                        {uploadedAsset && (
                                            <p className="text-[10px] text-emerald-700 font-sans pt-0.5 flex items-center gap-1">
                                                <CheckCircle2 className="w-3 h-3" />
                                                Uploaded to ImageKit ({uploadedAsset.fileId})
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Thumbnail Preview */}
                        {selectedVideo && (
                            <div className="p-3 rounded-xl bg-[#EAE2D7] border border-[#D6CDC2] space-y-2">
                                <span className="text-[10px] font-mono uppercase text-[#8C8278] block">
                                    Poster Thumbnail Frame
                                </span>
                                <div className="flex items-center gap-3">
                                    {capturedThumbnailUrl && (
                                        <div className="w-20 h-12 rounded border border-[#D6CDC2] overflow-hidden shrink-0 bg-black">
                                            <img
                                                src={capturedThumbnailUrl}
                                                alt="Captured frame"
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                    )}
                                    <div className="text-[10px] text-[#6B625A] flex-1">
                                        <span>
                                            {isCapturingFrame
                                                ? "Extracting frame..."
                                                : "Auto-captured 1.0s poster frame"}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Right: Metadata Inputs */}
                    <div className="md:col-span-7 space-y-3.5">
                        <div>
                            <label className="block text-[11px] font-mono uppercase text-[#6B625A] mb-1">
                                {WORK_PROJECT_FIELDS.title.label} <span className="text-red-600">*</span>
                            </label>
                            <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder={WORK_PROJECT_FIELDS.title.placeholder}
                                disabled={busy}
                                className="w-full px-3 py-2 text-xs bg-[#EAE2D7] border border-[#D6CDC2] rounded-lg text-[#14100E] placeholder-[#8C8278] focus:outline-none focus:border-[#14100E]"
                                required
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-[11px] font-mono uppercase text-[#6B625A] mb-1">
                                    {WORK_PROJECT_FIELDS.client.label}
                                </label>
                                <input
                                    type="text"
                                    value={client}
                                    onChange={(e) => setClient(e.target.value)}
                                    placeholder={WORK_PROJECT_FIELDS.client.placeholder}
                                    disabled={busy}
                                    className="w-full px-3 py-2 text-xs bg-[#EAE2D7] border border-[#D6CDC2] rounded-lg text-[#14100E] placeholder-[#8C8278] focus:outline-none focus:border-[#14100E]"
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-mono uppercase text-[#6B625A] mb-1">
                                    {WORK_PROJECT_FIELDS.stationName.label}
                                </label>
                                <input
                                    type="text"
                                    value={stationName}
                                    onChange={(e) => setStationName(e.target.value)}
                                    placeholder={WORK_PROJECT_FIELDS.stationName.placeholder}
                                    disabled={busy}
                                    className="w-full px-3 py-2 text-xs bg-[#EAE2D7] border border-[#D6CDC2] rounded-lg text-[#14100E] placeholder-[#8C8278] focus:outline-none focus:border-[#14100E]"
                                />
                            </div>
                        </div>

                        {/* Floating Tag Selector */}
                        <div>
                            <label className="block text-[11px] font-mono uppercase text-[#6B625A] mb-1.5">
                                Primary Category Tag
                            </label>
                            <div className="flex flex-wrap gap-1.5">
                                {DEFAULT_FLOATING_TAGS.map((tag) => {
                                    const isSel = floatingTag === tag && !customTag;
                                    return (
                                        <button
                                            key={tag}
                                            type="button"
                                            disabled={busy}
                                            onClick={() => {
                                                setFloatingTag(tag);
                                                setCustomTag("");
                                            }}
                                            className={`px-2.5 py-1 text-[10px] font-mono font-semibold rounded-md border transition-colors ${
                                                isSel
                                                    ? "bg-[#14100E] text-[#F4EDE4] border-[#14100E]"
                                                    : "bg-[#EAE2D7] text-[#6B625A] border-[#D6CDC2] hover:text-[#14100E]"
                                            }`}
                                        >
                                            {tag}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Technical Package Details */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-[10px] font-mono uppercase text-[#6B625A] mb-1">
                                    Camera
                                </label>
                                <CameraCombobox
                                    value={camera}
                                    onChange={setCamera}
                                    disabled={busy}
                                />
                            </div>

                            <div>
                                <label className="block text-[10px] font-mono uppercase text-[#6B625A] mb-1">
                                    Ratio
                                </label>
                                <select
                                    value={formatRatio}
                                    onChange={(e) => setFormatRatio(e.target.value)}
                                    disabled={busy}
                                    className="w-full px-2.5 py-1.5 text-xs bg-[#EAE2D7] border border-[#D6CDC2] rounded-lg text-[#14100E] focus:outline-none focus:border-[#14100E]"
                                >
                                    {RATIO_OPTIONS.map((r) => (
                                        <option key={r} value={r}>
                                            {r}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Summary */}
                        <div>
                            <label className="block text-[11px] font-mono uppercase text-[#6B625A] mb-1">
                                {WORK_PROJECT_FIELDS.summary.label}
                            </label>
                            <textarea
                                rows={2}
                                value={summary}
                                onChange={(e) => setSummary(e.target.value)}
                                placeholder={WORK_PROJECT_FIELDS.summary.placeholder}
                                disabled={busy}
                                className="w-full px-3 py-2 text-xs bg-[#EAE2D7] border border-[#D6CDC2] rounded-lg text-[#14100E] placeholder-[#8C8278] focus:outline-none focus:border-[#14100E] resize-none"
                            />
                        </div>

                        {/* Submit Button */}
                        <div className="pt-2 flex justify-end">
                            <button
                                type="submit"
                                disabled={busy || !selectedVideo || !title.trim()}
                                className="px-5 py-2.5 rounded-lg bg-[#14100E] hover:bg-[#2A2420] text-[#F4EDE4] text-xs font-mono uppercase tracking-wider font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
                            >
                                {submitting ? (
                                    <span>
                                        {uploadPhase === "uploading_imagekit"
                                            ? `Uploading (${uploadProgress}%)...`
                                            : "Saving Project..."}
                                    </span>
                                ) : compressionResult ? (
                                    <>
                                        <ArrowRight className="w-4 h-4" />
                                        <span>
                                            {uploadedAsset
                                                ? "Retry Save Project"
                                                : "Upload to ImageKit & Publish"}
                                        </span>
                                    </>
                                ) : (
                                    <>
                                        <Plus className="w-4 h-4" />
                                        <span>Compress, Upload &amp; Publish</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </form>
        </div>
    );
}
