import multer from "multer";

const upload = multer({
  // Simpan file sementara di memori (nanti dikirim ke Cloudinary)
  storage: multer.memoryStorage(),

  // Batas ukuran file: 2 MB
  limits: {
    fileSize: 2 * 1024 * 1024,
  },

  // Saring tipe file
  fileFilter: (req, file, callback) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    // Kalau tipe file tidak ada di daftar, tolak
    if (!allowedTypes.includes(file.mimetype)) {
      return callback(new Error("File harus berupa JPG, PNG, atau WEBP"));
    }

    // Kalau tipe sesuai, terima
    callback(null, true);
  },
});

export default upload;
