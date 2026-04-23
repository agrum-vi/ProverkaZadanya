"""AI task generation and evaluation API."""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List

router = APIRouter()

# Request model
class CodeRequest(BaseModel):
    code: str
    language: str

# Response model
class VariationResponse(BaseModel):
    variations: List[str]
    evaluation: List[dict]

@router.post("/generate", response_model=VariationResponse)
async def generate_task(req: CodeRequest):
    """
   Stub endpoint that pretends to generate task variations and evaluate code.
    In production replace with real AI integration (e.g., OpenAI, local LLM).
    """
    # Placeholder logic - just return the same code as a variation
    variations = [req.code]  # replace with real generation
    # Dummy evaluation: syntax check not performed
    evaluation = [
        {"score": 0, "comment": "Placeholder evaluation"}
        for _ in range(len(variations))
    ]
    return VariationResponse(variations=variations, evaluation=evaluation)