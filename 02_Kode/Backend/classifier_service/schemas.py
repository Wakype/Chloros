from typing import Dict, Literal, Optional
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str = Field(..., examples=["ok"])
    model_loaded: bool = Field(..., examples=[True])


class PredictionSuccessResponse(BaseModel):
    status: Literal["success"] = "success"
    predicted_label: str = Field(..., examples=["Bercak Daun"])
    confidence: float = Field(..., ge=0.0, le=1.0, examples=[0.9412])
    probabilities: Dict[str, float] = Field(
        ...,
        examples=[
            {
                "Bercak Daun": 0.9412,
                "Hawar Daun": 0.0315,
                "Karat Daun": 0.0201,
                "Sehat": 0.0072,
            }
        ],
    )


class PredictionLowConfidenceResponse(BaseModel):
    status: Literal["low_confidence"] = "low_confidence"
    reason: Optional[Literal["blurry"]] = Field(
        default=None,
        description="Bernilai `blurry` jika foto ditolak karena buram; tidak dikirim jika skornya yang rendah.",
    )
    predicted_label: Optional[str] = Field(default=None, examples=[None])
    candidate_label: str = Field(..., examples=["Bercak Daun"])
    confidence: float = Field(..., ge=0.0, le=1.0, examples=[0.4218])
    message: str = Field(
        ...,
        examples=["Citra kurang jelas atau tidak dikenali. Silakan foto ulang."],
    )
    probabilities: Dict[str, float] = Field(
        ...,
        examples=[
            {
                "Bercak Daun": 0.4218,
                "Hawar Daun": 0.3105,
                "Karat Daun": 0.1620,
                "Sehat": 0.1057,
            }
        ],
    )


class ErrorResponse(BaseModel):
    detail: str = Field(
        ...,
        examples=["Format file tidak didukung. Kirim file gambar (JPEG, JPG, atau PNG)."],
    )