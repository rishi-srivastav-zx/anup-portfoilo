"use client";

import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile, toBlobURL } from "@ffmpeg/util";
import { getVideoMetadata } from "@/app/utils/videoConverter";

export type CompressionPresetId = "high" | "balanced" | "smaller" | "maximum";

export type CompressionPhase =
    | "idle"
    | "initializing"
    | "analyzing"
    | "compressing"
    | "completed"
    | "cancelled"
    | "error";

export interface CompressionPreset {
    id: CompressionPresetId;
    label: string;
    shortDesc: string;
    crf: number;
    audioBitrate: string;
    maxWidth: number | null;
    ffmpegPreset: "ultrafast" | "superfast" | "veryfast";
}

export const COMPRESSION_PRESETS: Record<CompressionPresetId, CompressionPreset> = {
    high: {
        id: "high",
        label: "High Quality",
        shortDesc: "CRF 23 • Original resolution • AAC 160k",
        crf: 23,
        audioBitrate: "160k",
        maxWidth: null,
        ffmpegPreset: "veryfast",
    },
    balanced: {
        id: "balanced",
        label: "Balanced (Default)",
        shortDesc: "CRF 26 • Up to 1080p • AAC 128k",
        crf: 26,
        audioBitrate: "128k",
        maxWidth: 1920,
        ffmpegPreset: "veryfast",
    },
    smaller: {
        id: "smaller",
        label: "Smaller Size",
        shortDesc: "CRF 29 • Up to 720p • AAC 96k",
        crf: 29,
        audioBitrate: "96k",
        maxWidth: 1280,
        ffmpegPreset: "veryfast",
    },
    maximum: {
        id: "maximum",
        label: "Maximum Compression",
        shortDesc: "CRF 32 • Up to 540p • AAC 64k",
        crf: 32,
        audioBitrate: "64k",
        maxWidth: 960,
        ffmpegPreset: "superfast",
    },
};

export interface DetailedVideoAnalysis {
    sizeBytes: number;
    duration: number;
    width: number;
    height: number;
    aspectRatio: number;
    resolution: string;
    estimatedBitrateKbps: number | null;
    fps: number | null;
    videoCodec: string | null;
    audioCodec: string | null;
    hasAudio: boolean;
    deviceMemoryGB: number | null;
}

export interface CompressionStrategy {
    presetId: CompressionPresetId;
    crf: number;
    maxWidth: number | null;
    audioBitrate: string;
    removeAudio: boolean;
    targetVideoBitrateCapKbps: number | null;
    note: string;
}

export interface CompressionResult {
    file: File;
    originalFile: File;
    originalSize: number;
    compressedSize: number;
    outputSize: number;
    spaceSavedBytes: number;
    spaceSavedPercent: number;
    keptOriginal: boolean;
    fallbackReason: string | null;
    analysis: DetailedVideoAnalysis;
    strategy: CompressionStrategy;
    durationMs: number;
}

export interface CompressionCallbacks {
    onPhaseChange?: (phase: CompressionPhase, message: string) => void;
    onProgress?: (percent: number) => void;
    onLog?: (message: string) => void;
    signal?: AbortSignal;
}

let ffmpegInstance: FFmpeg | null = null;
let ffmpegLoadPromise: Promise<FFmpeg> | null = null;
let activeCompressionLock = false;

function resetFFmpegSingleton() {
    if (ffmpegInstance) {
        try {
            ffmpegInstance.terminate();
        } catch {
            // ignore termination errors
        }
    }
    ffmpegInstance = null;
    ffmpegLoadPromise = null;
}

/**
 * Lazily loads FFmpeg.wasm inside its Web Worker using same-origin core assets.
 */
async function getOrLoadFFmpeg(
    onLog?: (msg: string) => void,
    signal?: AbortSignal,
): Promise<FFmpeg> {
    if (signal?.aborted) {
        throw new DOMException("Compression cancelled", "AbortError");
    }

    if (ffmpegInstance && ffmpegInstance.loaded) {
        return ffmpegInstance;
    }

    if (ffmpegLoadPromise) {
        return ffmpegLoadPromise;
    }

    ffmpegLoadPromise = (async () => {
        const ffmpeg = new FFmpeg();
        if (onLog) {
            ffmpeg.on("log", ({ message }) => onLog(message));
        }

        try {
            const coreURL = await toBlobURL(
                "/ffmpeg/ffmpeg-core.js",
                "text/javascript",
            );
            const wasmURL = await toBlobURL(
                "/ffmpeg/ffmpeg-core.wasm",
                "application/wasm",
            );

            await ffmpeg.load({ coreURL, wasmURL });
            ffmpegInstance = ffmpeg;
            return ffmpeg;
        } catch (err) {
            ffmpegLoadPromise = null;
            throw new Error(
                `Failed to initialize FFmpeg.wasm in Web Worker: ${
                    err instanceof Error ? err.message : String(err)
                }`,
            );
        }
    })();

    return ffmpegLoadPromise;
}

/**
 * Parses FFmpeg stream logs for codec, fps, and audio presence.
 */
function parseFFmpegLogs(logs: string[]) {
    let videoCodec: string | null = null;
    let audioCodec: string | null = null;
    let fps: number | null = null;
    let hasAudio = false;

    for (const line of logs) {
        if (line.includes("Stream #") && line.includes("Video:")) {
            const codecMatch = line.match(/Video:\s*([a-zA-Z0-9_]+)/);
            if (codecMatch) videoCodec = codecMatch[1].toLowerCase();

            const fpsMatch = line.match(/(\d+(?:\.\d+)?)\s*fps/);
            if (fpsMatch) fps = parseFloat(fpsMatch[1]);
        }
        if (line.includes("Stream #") && line.includes("Audio:")) {
            hasAudio = true;
            const audioMatch = line.match(/Audio:\s*([a-zA-Z0-9_]+)/);
            if (audioMatch) audioCodec = audioMatch[1].toLowerCase();
        }
    }

    return { videoCodec, audioCodec, fps, hasAudio };
}

/**
 * Builds an intelligent H.264/AAC compression strategy based on source properties.
 */
export function buildCompressionStrategy(
    analysis: DetailedVideoAnalysis,
    presetId: CompressionPresetId = "balanced",
    removeAudio = false,
): CompressionStrategy {
    const preset = COMPRESSION_PRESETS[presetId] || COMPRESSION_PRESETS.balanced;
    let crf = preset.crf;
    let maxWidth = preset.maxWidth;
    let audioBitrate = preset.audioBitrate;
    let targetVideoBitrateCapKbps: number | null = null;
    const notes: string[] = [];

    // Never upscale source video
    if (maxWidth && analysis.width > 0 && analysis.width <= maxWidth) {
        maxWidth = null;
    }

    // Avoid over-compressing already low-bitrate H.264/HEVC/VP9 sources
    const isAlreadyLowBitrate =
        analysis.estimatedBitrateKbps !== null &&
        ((analysis.width >= 1920 && analysis.estimatedBitrateKbps < 1800) ||
            (analysis.width >= 1280 &&
                analysis.width < 1920 &&
                analysis.estimatedBitrateKbps < 1000) ||
            (analysis.width < 1280 && analysis.estimatedBitrateKbps < 600));

    if (isAlreadyLowBitrate && presetId !== "maximum") {
        crf = Math.max(22, crf - 2);
        notes.push("Source already low-bitrate; eased CRF to preserve clarity");
    }

    // Cap high-bitrate sources reasonably for web delivery
    if (
        analysis.estimatedBitrateKbps !== null &&
        analysis.estimatedBitrateKbps > 12000 &&
        presetId === "balanced"
    ) {
        targetVideoBitrateCapKbps = 6000;
        notes.push("Applied 6 Mbps maxrate cap for web streaming");
    }

    // Low-memory browser safeguard for large >80MB files
    if (
        analysis.deviceMemoryGB !== null &&
        analysis.deviceMemoryGB <= 4 &&
        analysis.sizeBytes > 80 * 1024 * 1024 &&
        (!maxWidth || maxWidth > 1280)
    ) {
        maxWidth = Math.min(analysis.width || 1280, 1280);
        notes.push("Capped output to 720p due to limited device memory");
    }

    return {
        presetId,
        crf,
        maxWidth,
        audioBitrate,
        removeAudio: removeAudio || !analysis.hasAudio,
        targetVideoBitrateCapKbps,
        note: notes.join("; ") || preset.shortDesc,
    };
}

/**
 * Compresses a video File in the browser using FFmpeg.wasm (libx264 + AAC -> MP4).
 */
export async function compressVideoInBrowser(
    file: File,
    options: {
        preset?: CompressionPresetId;
        removeAudio?: boolean;
    } = {},
    callbacks: CompressionCallbacks = {},
): Promise<CompressionResult> {
    if (activeCompressionLock) {
        throw new Error(
            "Another video compression is already in progress. Please wait or cancel it first.",
        );
    }

    activeCompressionLock = true;
    const startTime = performance.now();
    const presetId = options.preset || "balanced";
    const removeAudio = Boolean(options.removeAudio);
    const { onPhaseChange, onProgress, onLog, signal } = callbacks;

    const extMatch = file.name.match(/\.([a-zA-Z0-9]+)$/);
    const inputExt = extMatch ? extMatch[1].toLowerCase() : "mp4";
    const inputName = `input_${Date.now()}.${inputExt}`;
    const outputName = `output_${Date.now()}.mp4`;

    let ffmpeg: FFmpeg | null = null;
    const capturedLogs: string[] = [];

    const logListener = ({ message }: { message: string }) => {
        capturedLogs.push(message);
        onLog?.(message);
    };

    const progressListener = ({ progress }: { progress: number }) => {
        if (typeof progress === "number" && Number.isFinite(progress)) {
            const pct = Math.min(99, Math.max(0, Math.round(progress * 100)));
            onProgress?.(pct);
        }
    };

    const onAbort = () => {
        resetFFmpegSingleton();
    };
    signal?.addEventListener("abort", onAbort, { once: true });

    try {
        // 1. Preflight memory check for large videos on constrained devices
        const deviceMemoryGB =
            typeof navigator !== "undefined" && "deviceMemory" in navigator
                ? Number((navigator as any).deviceMemory) || null
                : null;
        if (
            file.size > 100 * 1024 * 1024 &&
            deviceMemoryGB !== null &&
            deviceMemoryGB <= 2
        ) {
            throw new Error(
                `This device reports ${deviceMemoryGB} GB RAM, which is insufficient to safely compress a ${(
                    file.size /
                    (1024 * 1024)
                ).toFixed(0)} MB video in the browser. Please use a desktop browser with >= 4 GB RAM or pre-compress the file.`
            );
        }

        // 2. Initialize FFmpeg.wasm
        onPhaseChange?.("initializing", "Initializing FFmpeg.wasm Web Worker...");
        onProgress?.(0);
        ffmpeg = await getOrLoadFFmpeg(undefined, signal);

        if (signal?.aborted) {
            throw new DOMException("Compression cancelled", "AbortError");
        }

        // 3. Analyze source video via browser metadata + FFmpeg probe logs
        onPhaseChange?.("analyzing", "Analyzing video resolution, duration & streams...");
        const browserMeta = await getVideoMetadata(file);

        ffmpeg.on("log", logListener);
        ffmpeg.on("progress", progressListener);

        const fileBytes = await fetchFile(file);
        await ffmpeg.writeFile(inputName, fileBytes);

        // Quick probe (ffmpeg -i input returns non-zero when no output is given, which is expected)
        try {
            await ffmpeg.exec(["-hide_banner", "-i", inputName]);
        } catch {
            // Expected: FFmpeg logs stream metadata to stderr before exiting
        }

        const probed = parseFFmpegLogs(capturedLogs);
        // If log didn't show audio explicitly, assume audio might exist unless logs clearly showed Video stream without Audio
        const sawVideoStream = capturedLogs.some((l) => l.includes("Video:"));
        const hasAudio = sawVideoStream ? probed.hasAudio : true;

        const analysis: DetailedVideoAnalysis = {
            sizeBytes: file.size,
            duration: browserMeta.duration,
            width: browserMeta.width,
            height: browserMeta.height,
            aspectRatio: browserMeta.aspectRatio,
            resolution: browserMeta.resolution,
            estimatedBitrateKbps: browserMeta.estimatedBitrateBps
                ? Math.round(browserMeta.estimatedBitrateBps / 1000)
                : null,
            fps: probed.fps,
            videoCodec: probed.videoCodec,
            audioCodec: probed.audioCodec,
            hasAudio,
            deviceMemoryGB,
        };

        const strategy = buildCompressionStrategy(analysis, presetId, removeAudio);
        const presetCfg = COMPRESSION_PRESETS[presetId];

        if (signal?.aborted) {
            throw new DOMException("Compression cancelled", "AbortError");
        }

        // 3. Build FFmpeg arguments (H.264 + AAC -> MP4)
        const args: string[] = [
            "-y",
            "-i",
            inputName,
            "-c:v",
            "libx264",
            "-preset",
            presetCfg.ffmpegPreset,
            "-crf",
            String(strategy.crf),
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
        ];

        // Scale filter: maintain aspect ratio, ensure even dimensions for libx264
        if (strategy.maxWidth && analysis.width > strategy.maxWidth) {
            args.push("-vf", `scale='min(${strategy.maxWidth},iw)':-2`);
        } else {
            args.push("-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2");
        }

        if (strategy.targetVideoBitrateCapKbps) {
            args.push(
                "-maxrate",
                `${strategy.targetVideoBitrateCapKbps}k`,
                "-bufsize",
                `${strategy.targetVideoBitrateCapKbps * 2}k`,
            );
        }

        if (strategy.removeAudio || !analysis.hasAudio) {
            args.push("-an");
        } else {
            args.push("-c:a", "aac", "-b:a", strategy.audioBitrate);
        }

        args.push(outputName);

        // 4. Execute compression
        onPhaseChange?.(
            "compressing",
            `Compressing (${presetCfg.label} • H.264 CRF ${strategy.crf})...`,
        );

        const exitCode = await ffmpeg.exec(args, undefined, { signal });
        if (exitCode !== 0) {
            throw new Error(`FFmpeg exited with status code ${exitCode}.`);
        }

        // Release input buffer from WASM MEMFS before reading output to minimize peak memory
        try {
            await ffmpeg.deleteFile(inputName);
        } catch {
            // ignore
        }

        const outData = await ffmpeg.readFile(outputName);
        if (!(outData instanceof Uint8Array) || outData.byteLength === 0) {
            throw new Error("FFmpeg produced an empty output file.");
        }

        const baseName = file.name.replace(/\.[^/.]+$/, "");
        const compressedBlob = new Blob([outData as unknown as BlobPart], {
            type: "video/mp4",
        });
        const compressedFile = new File([compressedBlob], `${baseName}-compressed.mp4`, {
            type: "video/mp4",
            lastModified: Date.now(),
        });

        onProgress?.(100);

        const originalSize = file.size;
        const compressedSize = compressedFile.size;
        const keptOriginal = compressedSize >= originalSize;
        const finalFile = keptOriginal ? file : compressedFile;
        const spaceSavedBytes = keptOriginal ? 0 : originalSize - compressedSize;
        const spaceSavedPercent = keptOriginal
            ? 0
            : Number(((spaceSavedBytes / originalSize) * 100).toFixed(1));

        onPhaseChange?.(
            "completed",
            keptOriginal
                ? "Original video is already smaller; retained original file."
                : `Compressed successfully (${spaceSavedPercent}% smaller).`,
        );

        return {
            file: finalFile,
            originalFile: file,
            originalSize,
            compressedSize,
            outputSize: finalFile.size,
            spaceSavedBytes,
            spaceSavedPercent,
            keptOriginal,
            fallbackReason: keptOriginal
                ? "Compressed output was larger than or equal to the original file; retained the smaller original."
                : null,
            analysis,
            strategy,
            durationMs: Math.round(performance.now() - startTime),
        };
    } catch (error: any) {
        if (error?.name === "AbortError" || signal?.aborted) {
            onPhaseChange?.("cancelled", "Compression cancelled by user.");
            throw error;
        }

        const rawMsg = error instanceof Error ? error.message : String(error);
        let friendlyMsg = rawMsg;

        if (/memory|oom|allocation|out of bounds/i.test(rawMsg)) {
            friendlyMsg =
                "Browser ran out of memory while compressing this video. Try a smaller preset, close other tabs, or upload a smaller file.";
            resetFFmpegSingleton();
        } else if (/invalid data|moov atom|could not find codec/i.test(rawMsg)) {
            friendlyMsg =
                "The selected video file appears corrupted or uses an unsupported codec.";
        }

        onPhaseChange?.("error", friendlyMsg);
        throw new Error(friendlyMsg);
    } finally {
        signal?.removeEventListener("abort", onAbort);
        if (ffmpeg) {
            ffmpeg.off("log", logListener);
            ffmpeg.off("progress", progressListener);
            try {
                await ffmpeg.deleteFile(inputName);
            } catch {
                // ignore if not written
            }
            try {
                await ffmpeg.deleteFile(outputName);
            } catch {
                // ignore if not written
            }
        }
        activeCompressionLock = false;
    }
}

export function cancelActiveCompression() {
    resetFFmpegSingleton();
    activeCompressionLock = false;
}
