import mysql from "mysql2/promise";

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: { rejectUnauthorized: false }, // Aiven wajib pakai SSL

  // [PERBAIKAN JAM] baca tanggal dari database sebagai UTC.
  // Aplikasi Flutter yang mengubahnya ke jam lokal (WIB).
  timezone: "Z",
});

// pastikan NOW() dan kolom TIMESTAMP di database juga pakai UTC
pool.on("connection", (koneksi) => {
  koneksi.query("SET time_zone = '+00:00'");
});

export default pool;
