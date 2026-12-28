import express from "express";
import swaggerUi from "swagger-ui-express";
import { rateLimit } from "express-rate-limit";
import swaggerSpec from "../config/swagger.js";
import OrchestratorService from "../service/OrchestratorService.js";
import uploadMiddleware from "../config/middleware/FileHandlingMiddleware.js";
import helmet from "helmet";
import multer from "multer";

const orcestratorService = new OrchestratorService();
const app = express();

// Nilai .env selalu berupa teks, jadi "false" harus dibandingkan sebagai teks
const swaggerEnabled = !["false", "0", ""].includes(
  (process.env.ENABLE_SWAGGER ?? "true").trim().toLowerCase()
);

app.use(
    helmet({
        contentSecurityPolicy: swaggerEnabled ? false : undefined,
    })
);

// Rate limit khusus endpoint prediksi (batasi spam upload ke CPU/RAM)
const predictLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 menit
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { detail: "Terlalu banyak permintaan scan. Coba lagi sebentar lagi." },
});

// Swagger UI & OpenAPI JSON (nonaktifkan di produksi dengan ENABLE_SWAGGER=false)
if (swaggerEnabled) {
  app.get("/openapi.json", (_req, res) => {
    res.status(200).json(swaggerSpec);
  });

  app.use(
    "/docs",
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
      customSiteTitle: "Chloros Orchestrator API Docs",
    })
  );
}

app.get("/api/ping", (_req, res) => {
  res.send("Chloros Orchestration Is Running!");
});

app.get("/api/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.post("/api/predict", predictLimiter, uploadMiddleware.single("leaf_img"), async (req, res) => {
  await orcestratorService.clasificationService(req, res);
});

app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  console.error("UPLOAD/APP ERROR:", err?.name, err?.code, err?.message);
  
  if (err?.code === "LIMIT_FILE_SIZE") {
    req.resume();
    res.set("Connection", "close");
    return res.status(413).json({ detail: "Ukuran file melebihi batas 10 MB." });
  }

  if (err instanceof multer.MulterError || err?.name === "MulterError") {
    req.resume();
    res.set("Connection", "close");
    return res.status(400).json({ detail: `Upload tidak valid: ${err.message}` });
  }

  const status = err.status || err.statusCode || 500;
  return res.status(status).json({
    detail: status < 500 ? err.message : "Terjadi kesalahan internal pada server.",
  });
});

export default app;