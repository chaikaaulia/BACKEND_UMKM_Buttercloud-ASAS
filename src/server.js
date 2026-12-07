import "dotenv/config";
import express from "express";
import cors from "cors";

import authRoutes from "./routes/authRoutes.js";
import categoryRoutes from "./routes/categoriRoutes.js";
import productRoutes from "./routes/ProductRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import { errorHandler } from "./middleware/erorHandler.js";
import pool from "./config/database.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "API DonatKu berjalan",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Endpoint tidak ditemukan",
  });
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// [BARU] Tambah kolom completed_at otomatis kalau belum ada,
// jadi tidak perlu menjalankan SQL manual.
async function siapkanDatabase() {
  try {
    const [kolom] = await pool.query(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'orders'
         AND COLUMN_NAME = 'completed_at'`,
    );

    if (kolom.length === 0) {
      await pool.query(
        "ALTER TABLE orders ADD COLUMN completed_at DATETIME NULL",
      );
      console.log("Kolom orders.completed_at berhasil ditambahkan");
    }
  } catch (error) {
    console.log("Gagal menyiapkan database:", error.message);
  }
}

app.listen(PORT, async () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
  await siapkanDatabase();
});
