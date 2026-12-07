import express from "express";

import {
  createOrder,
  getOrders,
  updateOrderStatus,
  deleteOrder,
} from "../controllers/orderControllers.js";

import { verifyToken, isAdmin } from "../middleware/authMiddleware.js";

const router = express.Router();

// Membuat pesanan
router.post("/", verifyToken, createOrder);

// Melihat pesanan
router.get("/", verifyToken, getOrders);

// Mengubah status pesanan
router.patch("/:id/status", verifyToken, isAdmin, updateOrderStatus);

// Menghapus pesanan
router.delete("/:id", verifyToken, isAdmin, deleteOrder);

export default router;
