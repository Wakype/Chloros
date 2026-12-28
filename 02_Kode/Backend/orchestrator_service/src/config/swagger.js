const swaggerSpec = {
  openapi: "3.0.3",
  info: {
    title: "Chloros Orchestrator API",
    version: "1.0.0",
    description:
      "API Gateway / Orchestrator untuk sistem klasifikasi penyakit daun **Chloros**.\n\n" +
      "Alur layanan: `Aplikasi Mobile → Orchestrator → Classifier Service → KG API → Aplikasi Mobile`.\n\n" +
      "- Gambar diproses secara *in-memory* (tidak disimpan permanen di server) dan riwayat dikelola lokal di aplikasi *mobile*.\n" +
      "- Layanan internal (`Classifier Service`, `KG API`, dan `Neo4j`) terisolasi di jaringan internal Docker dan hanya diakses melalui Orchestrator.\n" +
      "- Dilengkapi *security header* (`helmet`) serta pembatasan laju permintaan (`express-rate-limit`) khusus pada `POST /api/predict`.",
  },
  servers: [
    {
      url: "/",
      description: "Host aktif saat ini (otomatis mengikuti alamat server)",
    },
    {
      url: "http://127.0.0.1:3000",
      description: "Pengembangan lokal",
    },
  ],
  tags: [
    {
      name: "Health",
      description: "Pemeriksaan status aktif layanan Orchestrator (dikecualikan dari rate limit prediksi).",
    },
    {
      name: "Classification",
      description: "Endpoint utama untuk unggah citra daun dan agregasi hasil prediksi + Knowledge Graph.",
    },
  ],
  paths: {
    "/api/ping": {
      get: {
        tags: ["Health"],
        summary: "Cek konektivitas Orchestrator",
        description: "Mengembalikan pesan teks sederhana bahwa server aktif.",
        responses: {
          200: {
            description: "Orchestrator berjalan normal.",
            content: {
              "text/plain": {
                schema: { type: "string" },
                example: "Chloros Orchestration Is Running!",
              },
            },
          },
        },
      },
    },
    "/api/health": {
      get: {
        tags: ["Health"],
        summary: "Health check JSON",
        description:
          "Digunakan oleh Docker `HEALTHCHECK`, monitoring, dan dependensi startup `cloudflared` untuk mengecek kesiapan layanan.",
        responses: {
          200: {
            description: "Layanan siap menerima request.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/HealthResponse" },
              },
            },
          },
        },
      },
    },
    "/api/predict": {
      post: {
        tags: ["Classification"],
        summary: "Klasifikasi citra daun & ambil info Knowledge Graph",
        description:
          "Menerima satu gambar daun (`JPEG`, `JPG`, atau `PNG`, maks. `10 MB`) pada field **`leaf_img`**, " +
          "meneruskannya ke layanan klasifikasi, lalu:\n\n" +
          '- Jika `status == "success"` dan data ditemukan di KG: mengembalikan prediksi lengkap beserta `knowledge_graph`.\n' +
          '- Jika `status == "success"` tetapi label tidak ditemukan (`404` dari KG API): tetap mengembalikan **`200 OK`** dengan `knowledge_graph: null` dan `message`.\n' +
          '- Jika `status == "low_confidence"`: melewati query Knowledge Graph (`predicted_label: null`, `knowledge_graph: null`) dan mengembalikan saran foto ulang.\n\n' +
          "**Rate limit:** dibatasi (default `20` permintaan/menit per IP; sesuaikan dengan konfigurasi `predictLimiter`).",
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                required: ["leaf_img"],
                properties: {
                  leaf_img: {
                    type: "string",
                    format: "binary",
                    description: "Satu file gambar daun berformat JPEG, JPG, atau PNG (maks. 10 MB).",
                  },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description:
              "Proses selesai. Periksa field `status` (`success` atau `low_confidence`) dan apakah `knowledge_graph` bernilai `null`.",
            content: {
              "application/json": {
                schema: {
                  oneOf: [
                    { $ref: "#/components/schemas/PredictionSuccessResponse" },
                    { $ref: "#/components/schemas/PredictionLowConfidenceResponse" },
                  ],
                },
                examples: {
                  success: {
                    summary: "Prediksi yakin + data KG ditemukan",
                    value: {
                      status: "success",
                      predicted_label: "Bercak Daun",
                      confidence: 0.9412,
                      probabilities: {
                        "Bercak Daun": 0.9412,
                        "Hawar Daun": 0.0315,
                        "Karat Daun": 0.0201,
                        Sehat: 0.0072,
                      },
                      knowledge_graph: {
                        penyakit: "Bercak Daun",
                        penyebab: ["Cercospora"],
                        penanganan: ["Fungisida"],
                        pencegahan: ["Rotasi Tanaman"],
                      },
                    },
                  },
                  success_kg_not_found: {
                    summary: "Prediksi yakin, data belum ada di KG (fallback 404)",
                    value: {
                      status: "success",
                      predicted_label: "Bercak Daun",
                      confidence: 0.9412,
                      probabilities: {
                        "Bercak Daun": 0.9412,
                        "Hawar Daun": 0.0315,
                        "Karat Daun": 0.0201,
                        Sehat: 0.0072,
                      },
                      knowledge_graph: null,
                      message: "Informasi penyakit belum tersedia di Knowledge Graph.",
                    },
                  },
                  low_confidence: {
                    summary: "Keyakinan rendah (< threshold)",
                    value: {
                      status: "low_confidence",
                      predicted_label: null,
                      candidate_label: "Bercak Daun",
                      confidence: 0.4218,
                      message: "Citra kurang jelas atau tidak dikenali. Silakan foto ulang.",
                      probabilities: {
                        "Bercak Daun": 0.4218,
                        "Hawar Daun": 0.3105,
                        "Karat Daun": 0.162,
                        Sehat: 0.1057,
                      },
                      knowledge_graph: null,
                    },
                  },
                },
              },
            },
          },
          400: {
            description: "Field `leaf_img` kosong, nama field/jumlah file tidak valid, format bukan gambar, atau citra rusak.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
                examples: {
                  missing_file: {
                    summary: "Field leaf_img kosong",
                    value: { detail: "leaf_img wajib diisi!" },
                  },
                  invalid_format: {
                    summary: "Format file bukan JPG/JPEG/PNG",
                    value: { detail: "Format file tidak didukung. Gunakan JPG, JPEG, atau PNG." },
                  },
                  invalid_upload: {
                    summary: "Error validasi Multer (mis. nama field salah / > 1 file)",
                    value: { detail: "Upload tidak valid: Unexpected field" },
                  },
                },
              },
            },
          },
          413: {
            description: "Ukuran file melebihi batas maksimum (10 MB).",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
                example: { detail: "Ukuran file melebihi batas 10 MB." },
              },
            },
          },
          429: {
            description:
              "Terlalu banyak permintaan prediksi dari IP yang sama (mengembalikan header standar `RateLimit-*`).",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
                example: { detail: "Terlalu banyak permintaan scan. Coba lagi sebentar lagi." },
              },
            },
          },
          500: {
            description: "Kesalahan internal tak terduga di dalam layanan Orchestrator.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
                example: { detail: "Terjadi kesalahan internal pada server." },
              },
            },
          },
          502: {
            description:
              "Layanan downstream (`Classifier Service` atau `KG API`) tidak dapat dijangkau, mengembalikan error `5xx`, atau merespons JSON tidak valid.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
                examples: {
                  classifier_error: {
                    summary: "Gagal terhubung ke Classifier Service",
                    value: { detail: "Gagal terhubung ke layanan klasifikasi." },
                  },
                  kg_error: {
                    summary: "Gagal terhubung / error dari KG API",
                    value: { detail: "Gagal terhubung ke layanan Knowledge Graph, coba lagi nanti." },
                  },
                },
              },
            },
          },
          504: {
            description: "Layanan `Classifier Service` atau `KG API` melewati batas waktu (timeout).",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
                examples: {
                  classifier_timeout: {
                    summary: "Classifier Service timeout",
                    value: { detail: "Layanan klasifikasi melewati batas waktu." },
                  },
                  kg_timeout: {
                    summary: "KG API timeout",
                    value: { detail: "Layanan Knowledge Graph melewati batas waktu, coba lagi nanti." },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
  components: {
    schemas: {
      HealthResponse: {
        type: "object",
        required: ["status"],
        properties: {
          status: { type: "string", example: "ok" },
        },
      },
      PredictionSuccessResponse: {
        type: "object",
        required: ["status", "predicted_label", "confidence", "probabilities"],
        properties: {
          status: { type: "string", enum: ["success"], example: "success" },
          predicted_label: { type: "string", example: "Bercak Daun" },
          confidence: {
            type: "number",
            format: "float",
            minimum: 0,
            maximum: 1,
            example: 0.9412,
          },
          probabilities: {
            type: "object",
            additionalProperties: { type: "number", format: "float" },
          },
          knowledge_graph: {
            type: "object",
            nullable: true,
            additionalProperties: true,
            description: "Data relasi penyakit dari layanan KG API (`null` jika data tidak ditemukan).",
          },
          message: {
            type: "string",
            nullable: true,
            description: "Pesan tambahan, hanya muncul saat `knowledge_graph` bernilai `null` (mis. fallback `404` dari KG API).",
            example: "Informasi penyakit belum tersedia di Knowledge Graph.",
          },
        },
      },
      PredictionLowConfidenceResponse: {
        type: "object",
        required: ["status", "predicted_label", "candidate_label", "confidence", "message", "probabilities"],
        properties: {
          status: { type: "string", enum: ["low_confidence"], example: "low_confidence" },
          reason: {
            type: "string",
            enum: ["blurry"],
            description: "Hanya dikirim jika foto ditolak karena buram.",
          },
          predicted_label: { type: "string", nullable: true, example: null },
          candidate_label: { type: "string", example: "Bercak Daun" },
          confidence: {
            type: "number",
            format: "float",
            minimum: 0,
            maximum: 1,
            example: 0.4218,
          },
          message: {
            type: "string",
            example: "Citra kurang jelas atau tidak dikenali. Silakan foto ulang.",
          },
          probabilities: {
            type: "object",
            additionalProperties: { type: "number", format: "float" },
          },
          knowledge_graph: {
            type: "object",
            nullable: true,
            example: null,
          },
        },
      },
      ErrorResponse: {
        type: "object",
        required: ["detail"],
        properties: {
          detail: { type: "string", example: "leaf_img wajib diisi!" },
        },
      },
    },
  },
};

export default swaggerSpec;