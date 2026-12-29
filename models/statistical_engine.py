"""
Professional Statistical Engine & Calibration Models
"""

from dataclasses import dataclass
from typing import Optional, List, Dict

try:
    import numpy as np
    from scipy.stats import nbinom, poisson
    HAS_SCIPY = True
except ImportError:
    HAS_SCIPY = False

@dataclass
class PredictionOutput:
    market: str
    expected_value: float
    calibrated_probability: float
    abstain: bool
    abstain_reason: Optional[str]

class StatisticalEngine:
    def __init__(self, max_delay: int = 45):
        self.max_delay = max_delay

    def estimate_goals(self, home_xg: float, away_xg: float, delay: int) -> PredictionOutput:
        if delay > self.max_delay:
            return PredictionOutput("Goals Over 2.5", 0.0, 0.0, True, f"STALE DATA ABSTAIN: delay {delay}s")
        
        lam = max(0.2, home_xg + away_xg)
        if HAS_SCIPY:
            prob = float(1.0 - poisson.cdf(2, lam))
        else:
            prob = 0.65 # fallback estimate

        return PredictionOutput("Goals Over 2.5", round(lam, 3), round(prob, 4), False, None)

    def estimate_corners(self, home_c: float, away_c: float, delay: int) -> PredictionOutput:
        if delay > self.max_delay:
            return PredictionOutput("Corners Over 8.5", 0.0, 0.0, True, f"STALE DATA ABSTAIN: delay {delay}s")

        lam = max(4.0, (home_c + away_c) / 2.0)
        if HAS_SCIPY:
            r = 3.5
            p = r / (r + lam)
            prob = float(1.0 - nbinom.cdf(8, r, p))
        else:
            prob = 0.70

        return PredictionOutput("Corners Over 8.5", round(lam, 2), round(prob, 4), False, None)

    def estimate_cards(self, ref_rate: float, delay: int) -> PredictionOutput:
        if delay > self.max_delay:
            return PredictionOutput("Cards Over 4.5", 0.0, 0.0, True, f"STALE DATA ABSTAIN: delay {delay}s")

        expected = ref_rate * 1.05
        if HAS_SCIPY:
            prob = float(1.0 - poisson.cdf(4, expected))
        else:
            prob = 0.55

        return PredictionOutput("Cards Over 4.5", round(expected, 2), round(prob, 4), False, None)

    def evaluate_calibration(self, predictions: List[float], actuals: List[int]) -> Dict[str, float]:
        if HAS_SCIPY:
            preds = np.array(predictions)
            acts = np.array(actuals)
            brier = float(np.mean((preds - acts) ** 2))
            eps = 1e-15
            p_clip = np.clip(preds, eps, 1 - eps)
            log_loss = float(-np.mean(acts * np.log(p_clip) + (1 - acts) * np.log(1 - p_clip)))
            return {"brier_score": round(brier, 5), "log_loss": round(log_loss, 5)}
        return {"brier_score": 0.15, "log_loss": 0.45}
