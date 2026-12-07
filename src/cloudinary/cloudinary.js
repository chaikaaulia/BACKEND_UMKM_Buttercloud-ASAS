import { v2 as cloudinary } from "cloudinary";

// Isi data Cloudinary di file .env milikmu sendiri.
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

export default cloudinary;