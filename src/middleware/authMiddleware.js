import jwt from "jsonwebtoken";

// 1. Cek apakah user sudah login (punya token)
function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;

  // Token harus dikirim dengan format: Bearer <token>
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Token tidak ditemukan. Silakan login.",
    });
  }

  // Ambil token-nya saja (buang kata "Bearer ")
  const token = authHeader.split(" ")[1];

  try {
    // Cek token asli atau tidak, lalu simpan datanya ke req.user
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next(); // lanjut ke proses berikutnya
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Token tidak valid atau sudah kedaluwarsa",
    });
  }
}

// 2. Cek apakah user adalah admin
function isAdmin(req, res, next) {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Hanya admin yang boleh melakukan tindakan ini",
    });
  }

  next(); // lanjut kalau admin
}

export { verifyToken, isAdmin };
