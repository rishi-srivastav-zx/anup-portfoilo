import { NextResponse } from "next/server";
import sharp from "sharp";

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB
const VIDEO_EXT_RE = /\.(mp4|mov|avi|mkv|webm|m4v|wmv|flv|3gp|ogv|mpeg|mpg)$/i;

export async function POST(request) {
    try {
        const formData = await request.formData();
        const file = formData.get("file");

        if (!file || typeof file === "string") {
            return NextResponse.json(
                { success: false, message: "Image file is required." },
                { status: 400 }
            );
        }

        const mime = (file.type || "").toLowerCase();
        const name = file.name || "";

        if (mime.startsWith("video/") || VIDEO_EXT_RE.test(name)) {
            return NextResponse.json(
                { success: false, message: "Video files are not allowed. Please upload a photo only." },
                { status: 415 }
            );
        }

        if (file.size > MAX_FILE_SIZE_BYTES) {
            return NextResponse.json(
                { success: false, message: "File exceeds the maximum 20MB limit." },
                { status: 413 }
            );
        }

        const arrayBuffer = await file.arrayBuffer();
        const inputBuffer = Buffer.from(arrayBuffer);

        const webpBuffer = await sharp(inputBuffer, { animated: true })
            .rotate()
            .resize({ width: 2000, withoutEnlargement: true })
            .webp({ quality: 85, effort: 4 })
            .toBuffer();

        return new NextResponse(webpBuffer, {
            status: 200,
            headers: {
                "Content-Type": "image/webp",
                "Cache-Control": "no-store",
            },
        });
    } catch (error) {
        console.error("[api/image-to-webp] Conversion error:", error);
        return NextResponse.json(
            {
                success: false,
                message: "Could not process this image. Please try another photo.",
            },
            { status: 422 }
        );
    }
}
