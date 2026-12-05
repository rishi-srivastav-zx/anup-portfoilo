"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { sketchbookService } from "@/api";
import { convertToWebP } from "@/app/utils/imageConverter";
import {
    MAX_PLATES,
    MAX_FILE_SIZE_BYTES,
    MAX_DESCRIPTION_WORDS,
    isVideoFile,
    isPhotoFile,
    countWords,
    clampToMaxWords,
} from "../config/curatedWorksConfig";

const CuratedWorksContext = createContext(null);

export function CuratedWorksProvider({ children }) {
    const [plates, setPlates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [convertingPreview, setConvertingPreview] = useState(false);
    const [errorMsg, setErrorMsg] = useState(null);
    const [successMsg, setSuccessMsg] = useState(null);

    // Form inputs for upload
    const [selectedFile, setSelectedFile] = useState(null);
    const [filePreview, setFilePreview] = useState(null);
    const [title, setTitle] = useState("");
    const [place, setPlace] = useState("");
    const [description, setDescription] = useState("");

    // Delete Modal
    const [deleteModalItem, setDeleteModalItem] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const fileInputRef = useRef(null);
    const previewUrlRef = useRef(null);

    const revokePreviewUrl = useCallback(() => {
        if (previewUrlRef.current) {
            URL.revokeObjectURL(previewUrlRef.current);
            previewUrlRef.current = null;
        }
    }, []);

    useEffect(() => {
        return () => revokePreviewUrl();
    }, [revokePreviewUrl]);

    // API Call: Fetch Plates
    const fetchPlates = useCallback(async (isSilent = false) => {
        if (!isSilent) setLoading(true);
        setErrorMsg(null);
        try {
            const res = await sketchbookService.getImages();
            if (res?.data) {
                setPlates(res.data);
            } else if (Array.isArray(res)) {
                setPlates(res);
            }
        } catch (err) {
            console.error("[CuratedWorksProvider] Failed to load plates:", err);
            setErrorMsg(
                err?.response?.data?.message || err.message || "Unable to load sketchbook plates."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchPlates();
    }, [fetchPlates]);

    // File selection: reject videos, convert any photo to WebP, and generate a guaranteed preview
    const handleFileSelect = async (file) => {
        if (!file) return;

        if (isVideoFile(file)) {
            setErrorMsg("Video files are not allowed. Please upload a photo/image only.");
            if (fileInputRef.current) fileInputRef.current.value = "";
            return;
        }

        if (!isPhotoFile(file)) {
            setErrorMsg("Unsupported file. Please upload a valid photo/image file.");
            if (fileInputRef.current) fileInputRef.current.value = "";
            return;
        }

        if (file.size > MAX_FILE_SIZE_BYTES) {
            setErrorMsg("File exceeds the maximum 20MB limit.");
            if (fileInputRef.current) fileInputRef.current.value = "";
            return;
        }

        setErrorMsg(null);
        setConvertingPreview(true);

        try {
            let webpFile;
            try {
                // Fast client-side conversion to WebP
                webpFile = await convertToWebP(file, 0.88, 2000, 2000);
            } catch {
                // Server-side Sharp fallback for formats browsers cannot decode natively (e.g. HEIC, HEIF, TIFF)
                const body = new FormData();
                body.append("file", file);
                const res = await fetch("/api/image-to-webp", {
                    method: "POST",
                    body,
                });
                if (!res.ok) {
                    const errJson = await res.json().catch(() => ({}));
                    throw new Error(errJson.message || "Could not convert this photo to WebP.");
                }
                const webpBlob = await res.blob();
                const baseName = file.name.replace(/\.[^/.]+$/, "") || "plate";
                webpFile = new File([webpBlob], `${baseName}.webp`, { type: "image/webp" });
            }

            revokePreviewUrl();
            const objectUrl = URL.createObjectURL(webpFile);
            previewUrlRef.current = objectUrl;

            setSelectedFile(webpFile);
            setFilePreview(objectUrl);

            if (!title) {
                const nameWithoutExt = file.name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ");
                setTitle(nameWithoutExt);
            }
        } catch (err) {
            console.error("[CuratedWorksProvider] Photo conversion failed:", err);
            setErrorMsg(err?.message || "Failed to process this photo. Please try another image.");
            if (fileInputRef.current) fileInputRef.current.value = "";
        } finally {
            setConvertingPreview(false);
        }
    };

    const clearSelectedFile = () => {
        revokePreviewUrl();
        setSelectedFile(null);
        setFilePreview(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const handleDescriptionChange = (nextValue) => {
        if (countWords(nextValue) > MAX_DESCRIPTION_WORDS) {
            setDescription(clampToMaxWords(nextValue, MAX_DESCRIPTION_WORDS));
            setErrorMsg(`Description cannot exceed ${MAX_DESCRIPTION_WORDS} words.`);
            return;
        }
        setDescription(nextValue);
    };

    // API Call: Upload Plate
    const handleSubmitPlate = async (e) => {
        if (e && e.preventDefault) e.preventDefault();

        if (!selectedFile) {
            setErrorMsg("Please choose an image file to upload.");
            return;
        }

        if (isVideoFile(selectedFile) || !isPhotoFile(selectedFile)) {
            setErrorMsg("Video files are not allowed. Please upload a photo/image only.");
            return;
        }

        if (countWords(description) > MAX_DESCRIPTION_WORDS) {
            setErrorMsg(`Description cannot exceed ${MAX_DESCRIPTION_WORDS} words.`);
            return;
        }

        if (plates.length >= MAX_PLATES) {
            setErrorMsg(`Maximum limit of ${MAX_PLATES} plates reached. Delete an existing plate to upload a new one.`);
            return;
        }

        if (!title.trim()) {
            setErrorMsg("Please provide a title for this plate.");
            return;
        }

        setUploading(true);
        setErrorMsg(null);
        setSuccessMsg(null);

        try {
            const formData = new FormData();
            formData.append("image", selectedFile);
            formData.append("title", title.trim());
            if (place.trim()) formData.append("place", place.trim());
            if (description.trim()) formData.append("description", description.trim());

            const res = await sketchbookService.uploadImage(formData);
            if (res?.success || res?.data) {
                setSuccessMsg("Plate uploaded successfully and converted to optimized WebP!");
                clearSelectedFile();
                setTitle("");
                setPlace("");
                setDescription("");
                await fetchPlates(true);
                setTimeout(() => setSuccessMsg(null), 4000);
            }
        } catch (err) {
            console.error("[CuratedWorksProvider] Upload failed:", err);
            setErrorMsg(
                err?.response?.data?.message || err.message || "Plate upload failed. Please try again."
            );
        } finally {
            setUploading(false);
        }
    };

    // API Call: Delete Plate
    const handleOpenDeleteModal = (plate) => setDeleteModalItem(plate);
    const handleCloseDeleteModal = () => setDeleteModalItem(null);

    const handleConfirmDelete = async () => {
        if (!deleteModalItem) return;
        setDeleting(true);

        try {
            await sketchbookService.deleteImage(deleteModalItem.id);
            setPlates((prev) => prev.filter((p) => p.id !== deleteModalItem.id));
            setDeleteModalItem(null);
            setSuccessMsg("Plate deleted successfully.");
            setTimeout(() => setSuccessMsg(null), 3000);
        } catch (err) {
            console.error("[CuratedWorksProvider] Delete failed:", err);
            setErrorMsg(err?.response?.data?.message || "Failed to delete plate.");
        } finally {
            setDeleting(false);
        }
    };

    // API Call: Reorder Plates
    const handleMovePlate = async (index, direction) => {
        const newPlates = [...plates];
        const targetIndex = direction === "up" ? index - 1 : index + 1;

        if (targetIndex < 0 || targetIndex >= newPlates.length) return;

        const temp = newPlates[index];
        newPlates[index] = newPlates[targetIndex];
        newPlates[targetIndex] = temp;

        setPlates(newPlates);

        try {
            const orderedIds = newPlates.map((p) => p.id);
            await sketchbookService.reorderImages(orderedIds);
        } catch (err) {
            console.error("[CuratedWorksProvider] Reorder failed:", err);
            fetchPlates(true);
        }
    };

    const handleRefresh = () => fetchPlates(true);

    const value = {
        // State
        plates,
        loading,
        uploading,
        convertingPreview,
        errorMsg,
        successMsg,
        selectedFile,
        filePreview,
        title,
        place,
        description,
        deleteModalItem,
        deleting,
        fileInputRef,

        // Setters / Handlers
        setTitle,
        setPlace,
        setDescription: handleDescriptionChange,
        setErrorMsg,
        setSuccessMsg,
        handleFileSelect,
        clearSelectedFile,
        handleSubmitPlate,
        handleOpenDeleteModal,
        handleCloseDeleteModal,
        handleConfirmDelete,
        handleMovePlate,
        handleRefresh,
    };

    return (
        <CuratedWorksContext.Provider value={value}>
            {children}
        </CuratedWorksContext.Provider>
    );
}

export function useCuratedWorks() {
    const context = useContext(CuratedWorksContext);
    if (!context) {
        throw new Error("useCuratedWorks must be used within a CuratedWorksProvider");
    }
    return context;
}

