import express from "express";

import { register, login, getMe } from "../controllers/authControllers.js";

import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);

// Mengecek akun berdasarkan token yang sedang aktif
router.get("/me", verifyToken, getMe);

export default router;
