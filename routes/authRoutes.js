import { Router } from "express";
import {
  login,
  getMe,
  seedAdminRemote,
  migrateSlugsRemote,
} from "../controllers/authController.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.post("/login", login);
router.get("/me", protect, getMe);
router.post("/seed-admin", seedAdminRemote);
router.post("/migrate-slugs", migrateSlugsRemote);

export default router;
