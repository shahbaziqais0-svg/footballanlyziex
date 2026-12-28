"""
Model Calibration & Scientific Evaluation Metrics
"""

import numpy as np
from typing import Dict, List

class ModelEvaluator:
    @staticmethod
    def evaluate(predictions: List[float], actuals: List[int]) -> Dict[str, float]:
        preds = np.array(predictions)
        acts = np.array(actuals)

        brier = np.mean((preds - acts) ** 2)
        eps = 1e-15
        preds_clip = np.clip(preds, eps, 1 - eps)
        log_loss = -np.mean(acts * np.log(preds_clip) + (1 - acts) * np.log(1 - preds_clip))

        return {
            "brier_score": round(float(brier), 5),
            "log_loss": round(float(log_loss), 5),
            "calibration_error": round(float(np.mean(np.abs(preds - acts))), 5)
        }
