function errorHandler(error, req, res, next) {
  console.error("ERROR REGISTER:", error);

  // Data masih digunakan
  if (error.code === "23503") {
    return res.status(409).json({
      success: false,
      message: "Data masih digunakan oleh data lain",
    });
  }

  // Data sudah ada
  if (error.code === "23505") {
    return res.status(409).json({
      success: false,
      message: "Data tersebut sudah terdaftar",
    });
  }

  // File tidak sesuai
  if (error.message.includes("File harus")) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  // File terlalu besar
  if (error.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({
      success: false,
      message: "Ukuran gambar maksimal 2 MB",
    });
  }

  // Error lainnya
  res.status(500).json({
    success: false,
    message: "Terjadi kesalahan pada server",
  });
}

export { errorHandler };
