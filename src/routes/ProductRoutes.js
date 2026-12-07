import express from "express";
import { getProducts, getProductById, createProduct, updateProduct, deleteProduct } from "../controllers/productControllers.js";
import { verifyToken, isAdmin } from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMinddleware.js";
const router = express.Router();

// Semua orang boleh lihat produk
router.get("/", getProducts);
router.get("/:id", getProductById);

// Khusus admin (harus login, lalu cek admin, lalu upload gambar)
router.post("/", verifyToken, isAdmin, upload.single("image"), createProduct);
router.put("/:id", verifyToken, isAdmin, upload.single("image"), updateProduct);
router.delete("/:id", verifyToken, isAdmin, deleteProduct);

export default router;
