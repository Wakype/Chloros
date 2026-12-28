import "dotenv/config";
import { configDotenv } from "dotenv";
configDotenv()

class OrchestratorService {
    CLASIFICATION_URI = process.env.CLASIFIER_URI;
    KG_URI = process.env.KG_URI;

    clasificationService = async (req, res) => {
        if (!req.file){
            return res.status(400).json({
                detail: "leaf_img wajib diisi!"
            });
        }

        let classification;

        try {
            const form = new FormData();
            const blob = new Blob([req.file.buffer], {type: req.file.mimetype});

            form.append("file", blob, req.file.originalname || "leaf.jpg");

            const response = await fetch(`${this.CLASIFICATION_URI}/api/predict`,{
                method: "POST",
                body: form,
                signal: AbortSignal.timeout(30_000),
            });

            const data = await response.json();

            if(!response.ok){
                return res.status(response.status).json(data);
            }

            classification = data;

        } catch (err) {
            
            const isTimeout = err.name === "TimeoutError" || err.name === "AbortError";
            return res.status(isTimeout ? 504 : 502).json({
            detail: isTimeout
                ? "Layanan klasifikasi melewati batas waktu."
                : "Gagal terhubung ke layanan klasifikasi.",
            });
        }

        
        if (classification.status == "low_confidence"){
            return res.status(200).json({
                ...classification,
                knowledge_graph: null
            });
        }

        const resKgService = await this.knowledgeGraphService(classification);
        
        if(resKgService.status != 200){
            return res.status(resKgService.status).json(resKgService);
        }

        return res.status(resKgService.status).json(resKgService);
    }

    knowledgeGraphService = async (clasification) => {
        if (!clasification) {
            return {
            status: 502,
            detail: "Terjadi kesalahan pada classifier service, coba lagi nanti.",
            };
        }

        const label = clasification.predicted_label;
        if (!label) {
            return {
            status: 200,
            data: { ...clasification, knowledge_graph: null },
            };
        }

        try {
            const response = await fetch(
            `${this.KG_URI}/api/penyakit/${encodeURIComponent(label)}`,
            { signal: AbortSignal.timeout(5000) }
            );


            if (response.status === 404) {
                return {
                    status: 200,
                    data: {
                    ...clasification,
                    knowledge_graph: null,
                    message: "Informasi penyakit belum tersedia di Knowledge Graph.",
                    },
                };
            }

            
            if (!response.ok) {
                console.error(`KG API HTTP error: ${response.status}`);
                return {
                    status: 502,
                    detail: "Layanan Knowledge Graph sedang bermasalah, coba lagi nanti.",
                };
            }

            const kgData = await response.json();
            return {
                status: 200,
                data: { ...clasification, knowledge_graph: kgData },
            };
        } catch (error) {
            console.error("KG service error:", error.name, error.message, error.cause);

            if (error.name === "TimeoutError" || error.name === "AbortError") {
                return {
                    status: 504,
                    detail: "Layanan Knowledge Graph melewati batas waktu, coba lagi nanti.",
                };
            }

            return {
                status: 502,
                detail: "Gagal terhubung ke layanan Knowledge Graph, coba lagi nanti.",
            };
        }
    }
}


export default OrchestratorService;