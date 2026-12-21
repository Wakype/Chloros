import multer from "multer";


const ALLOWED_MIME = new Set(["image/jpeg", "image/jpg", "image/png"]);

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  files: 1,
  fileFilter: (_req, file, cb) => {
    const mime = (file.mimetype || "").split(";")[0].trim().toLowerCase();
    if (!ALLOWED_MIME.has(mime)) {
      const err = new Error("Format file tidak didukung. Kirim JPEG, JPG, atau PNG.");
      err.status = 400;
      return cb(err, false);
    }
    cb(null, true);
  },
});


export default uploadMiddleware;