import axios from "axios";
import axiosClient from "../client/axiosclients";
import { ENDPOINTS } from "../constants/apiEndpoints";

export const workProjectService = {
    /**
     * Fetch all work transit projects
     * @param {object} [params]
     */
    async getProjects(params = {}) {
        const response = await axiosClient.get(ENDPOINTS.WORK_PROJECTS.LIST, { params });
        return response.data;
    },

    /**
     * Get single project by ID
     */
    async getProjectById(id) {
        const endpoint = ENDPOINTS.WORK_PROJECTS.DETAIL.replace(":id", id);
        const response = await axiosClient.get(endpoint);
        return response.data;
    },

    /**
     * Request short-lived ImageKit client upload auth parameters from backend
     */
    async getUploadAuth() {
        const response = await axiosClient.get(ENDPOINTS.WORK_PROJECTS.UPLOAD_AUTH);
        return response.data;
    },

    /**
     * Upload compressed video directly from browser to ImageKit (bypasses backend/Vercel)
     * @param {File} file
     * @param {object} authParams
     * @param {Function} [onUploadProgress]
     * @param {AbortSignal} [signal]
     */
    async uploadVideoToImageKit(file, authParams, onUploadProgress, signal) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("fileName", file.name);
        formData.append("publicKey", authParams.publicKey);
        formData.append("signature", authParams.signature);
        formData.append("expire", String(authParams.expire));
        formData.append("token", authParams.token);
        formData.append("folder", authParams.folder || "/portfolio/work-videos");
        formData.append("useUniqueFileName", "true");
        formData.append("tags", "work-project,transit-video");

        const response = await axios.post(
            "https://upload.imagekit.io/api/v1/files/upload",
            formData,
            {
                timeout: 0, // No arbitrary 30s timeout for large direct uploads
                onUploadProgress,
                signal,
            }
        );

        return response.data;
    },

    /**
     * Create work project with verified ImageKit video URL/file_id and optional thumbnail
     * @param {FormData} formData
     * @param {Function} [onUploadProgress]
     */
    async createProject(formData, onUploadProgress) {
        const response = await axiosClient.post(ENDPOINTS.WORK_PROJECTS.CREATE, formData, {
            headers: {
                "Content-Type": "multipart/form-data",
            },
            onUploadProgress,
        });
        return response.data;
    },

    /**
     * Update project metadata or replace video/thumbnail
     * @param {string} id
     * @param {FormData|object} data
     */
    async updateProject(id, data) {
        const endpoint = ENDPOINTS.WORK_PROJECTS.UPDATE.replace(":id", id);
        const isFormData = data instanceof FormData;
        const response = await axiosClient.put(endpoint, data, {
            headers: isFormData ? { "Content-Type": "multipart/form-data" } : {},
        });
        return response.data;
    },

    /**
     * Delete project by ID
     * @param {string} id
     */
    async deleteProject(id) {
        const endpoint = ENDPOINTS.WORK_PROJECTS.DELETE.replace(":id", id);
        const response = await axiosClient.delete(endpoint);
        return response.data;
    },

    /**
     * Reorder projects
     * @param {string[]} orderedIds
     */
    async reorderProjects(orderedIds) {
        const response = await axiosClient.put(ENDPOINTS.WORK_PROJECTS.REORDER, { orderedIds });
        return response.data;
    },
};

export default workProjectService;

