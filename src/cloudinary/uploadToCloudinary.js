import cloudinary from "./cloudinary.js";

// Fungsi untuk upload file (gambar) ke Cloudinary
function uploadToCloudinary(fileBuffer) {
  return new Promise((resolve, reject) => {
    // Siapkan "jalur" upload ke folder donatku di Cloudinary
    const stream = cloudinary.uploader.upload_stream(
      { folder: "donatku" },
      (error, result) => {
        if (error) {
          reject(error); // kalau gagal
        } else {
          resolve(result); // kalau berhasil
        }
      }
    );

    // Kirim isi file ke Cloudinary
    stream.end(fileBuffer);
  });
}

export default uploadToCloudinary;