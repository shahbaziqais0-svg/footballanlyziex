"""
Cards Statistical Engine (Poisson / Hazard referee model)
"""

import numpy as np
from scipy.stats import poisson
from dataclasses import dataclass
from typing import Optional

@dataclass
class CardPrediction:
    market: str
    expected_cards: float
    calibrated_probability: float
    abstain: bool
    abstain_reason: Optional[str]

class CardsEngine:
    def estimate(self, referee_rate: float, fatigue: float, abstain: bool, reason: Optional[str]) -> CardPrediction:
        if abstain:
            return CardPrediction("Cards Over 4.5", 0.0, 0.0, True, reason)

        expected = referee_rate * 1.05 + fatigue
        prob_over = float(1.0 - poisson.cdf(4, expected))

        return CardPrediction(
            market="Cards Over 4.5",
            expected_cards=round(expected, 2),
            calibrated_probability=round(prob_over, 4),
            abstain=False,
            abstain_reason=None
        )
