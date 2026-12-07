import { Router } from "express";
import { upload } from "../middleware/uploadMiddleware.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRoles } from "../middleware/authorize.js";
import {
    handleGetUploadAuth,
    handleGetWorkProjects,
    handleGetWorkProjectById,
    handleCreateWorkProject,
    handleUpdateWorkProject,
    handleDeleteWorkProject,
    handleReorderWorkProjects,
} from "../controllers/workProject.controller.js";

const router = Router();

// Only thumbnail images pass through multer; videos are uploaded directly from browser to ImageKit
const projectThumbnailUpload = upload.fields([
    { name: "thumbnail", maxCount: 1 },
]);

// Admin: get ImageKit direct upload authentication parameters
router.get(
    "/upload-auth",
    authenticate,
    authorizeRoles("admin"),
    handleGetUploadAuth
);

// Public: get all work projects
router.get("/", handleGetWorkProjects);

// Public: get project by id
router.get("/:id", handleGetWorkProjectById);

// Admin: create project with verified ImageKit video URL/file_id & optional thumbnail
router.post(
    "/",
    authenticate,
    authorizeRoles("admin"),
    projectThumbnailUpload,
    handleCreateWorkProject
);

// Admin: reorder projects
router.put(
    "/reorder",
    authenticate,
    authorizeRoles("admin"),
    handleReorderWorkProjects
);

// Admin: update project
router.put(
    "/:id",
    authenticate,
    authorizeRoles("admin"),
    projectThumbnailUpload,
    handleUpdateWorkProject
);

// Admin: delete project
router.delete(
    "/:id",
    authenticate,
    authorizeRoles("admin"),
    handleDeleteWorkProject
);

export default router;

