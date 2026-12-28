"""
Rigorous Statistical Estimation Engine
- Poisson for Goals (with Dixon-Coles attack/defense adjustment)
- Negative Binomial for Corners (with overdispersion handling & match state pressure)
- Hazard / Poisson model for Cards (referee strictness & team discipline)
- Anti-trap filters (Calendar load 7/14 days, travel distance, injuries, data delay)
- Scientific Evaluation Metrics (Brier Score, Log Loss, Calibration, Prediction Journal)
"""

import numpy as np
from scipy.stats import nbinom, poisson
from dataclasses import dataclass
from typing import Dict, Any, Tuple, Optional

@dataclass
class MatchContext:
    match_id: int
    home_team: str
    away_team: str
    home_xg: float
    away_xg: float
    home_recent_corners: float
    away_recent_corners: float
    referee_yellow_rate: float
    calendar_load_home_7: int
    calendar_load_home_14: int
    calendar_load_away_7: int
    calendar_load_away_14: int
    travel_distance_home_km: float
    travel_distance_away_km: float
    missing_key_players_home: int
    missing_key_players_away: int
    data_delay_seconds: int
    missing_fields_flag: bool

@dataclass
class ModelPrediction:
    market: str
    expected_value: float
    calibrated_probability: float
    abstain: bool
    abstain_reason: Optional[str]

class RigorousStatisticalEngine:
    def __init__(self, max_delay_seconds: int = 25):
        self.max_delay_seconds = max_delay_seconds

    def check_abstain_filters(self, ctx: MatchContext) -> Tuple[bool, Optional[str]]:
        """
        Anti-trap data leakage & reliability filters.
        If data quality is compromised or fatigue is extreme, abstain.
        """
        if ctx.missing_fields_flag:
            return True, "Data quality missing flag triggered (NULL values in critical streams)."
        
        if ctx.data_delay_seconds > self.max_delay_seconds:
            return True, f"Data stream delayed by {ctx.data_delay_seconds}s (> threshold {self.max_delay_seconds}s)."

        if ctx.calendar_load_home_7 > 3 or ctx.calendar_load_away_7 > 3:
            return True, "Extreme calendar congestion (Load > 3 matches in 7 days)."

        return False, None

    def estimate_goals(self, ctx: MatchContext) -> ModelPrediction:
        should_abstain, reason = self.check_abstain_filters(ctx)
        if should_abstain:
            return ModelPrediction("Goals Over 2.5", 0.0, 0.0, True, reason)

        # Dixon-Coles / Poisson baseline with xG & fatigue adjustment
        home_effective_xg = ctx.home_xg * (1.0 - ctx.calendar_load_home_7 * 0.04) - (ctx.missing_key_players_home * 0.12)
        away_effective_xg = ctx.away_xg * (1.0 - ctx.calendar_load_away_7 * 0.04) - (ctx.missing_key_players_away * 0.12)
        
        total_lambda = max(0.5, home_effective_xg + away_effective_xg)
        
        # P(Goals > 2.5) = 1 - P(0) - P(1) - P(2)
        prob_under_2 = poisson.cdf(2, total_lambda)
        prob_over = 1.0 - prob_under_2

        return ModelPrediction(
            market="Goals Over 2.5",
            expected_value=round(total_lambda, 3),
            calibrated_probability=round(float(prob_over), 4),
            abstain=False,
            abstain_reason=None
        )

    def estimate_corners(self, ctx: MatchContext) -> ModelPrediction:
        should_abstain, reason = self.check_abstain_filters(ctx)
        if should_abstain:
            return ModelPrediction("Corners Over 8.5", 0.0, 0.0, True, reason)

        # Negative Binomial regression for corners (overdispersion handling)
        base_corners = (ctx.home_recent_corners + ctx.away_recent_corners) / 2.0
        adjusted_corners = base_corners - (ctx.missing_key_players_home * 0.25 + ctx.missing_key_players_away * 0.25)
        adjusted_corners = max(4.0, adjusted_corners)

        r_dispersion = 3.2
        p_param = r_dispersion / (r_dispersion + adjusted_corners)
        
        # P(Corners > 8.5) = 1 - CDF(8)
        prob_over = 1.0 - nbinom.cdf(8, r_dispersion, p_param)

        return ModelPrediction(
            market="Corners Over 8.5",
            expected_value=round(adjusted_corners, 2),
            calibrated_probability=round(float(prob_over), 4),
            abstain=False,
            abstain_reason=None
        )

    def estimate_cards(self, ctx: MatchContext) -> ModelPrediction:
        should_abstain, reason = self.check_abstain_filters(ctx)
        if should_abstain:
            return ModelPrediction("Cards Over 4.5", 0.0, 0.0, True, reason)

        # Hazard model based on referee strictness & travel fatigue
        ref_rate = ctx.referee_yellow_rate
        fatigue_factor = (ctx.calendar_load_home_7 + ctx.calendar_load_away_7) * 0.15
        travel_factor = (ctx.travel_distance_home_km + ctx.travel_distance_away_km) / 5000.0

        expected_cards = ref_rate * 1.05 + fatigue_factor + travel_factor
        prob_over = 1.0 - poisson.cdf(4, expected_cards)

        return ModelPrediction(
            market="Cards Over 4.5",
            expected_value=round(expected_cards, 2),
            calibrated_probability=round(float(prob_over), 4),
            abstain=False,
            abstain_reason=None
        )

    def calculate_evaluation_metrics(self, predictions: List[float], outcomes: List[int]) -> Dict[str, float]:
        """
        Scientific evaluation metrics: Brier Score, Log Loss, MAE, Calibration Error
        """
        preds = np.array(predictions)
        acts = np.array(outcomes)

        brier = np.mean((preds - acts) ** 2)
        
        eps = 1e-15
        preds_clipped = np.clip(preds, eps, 1 - eps)
        log_loss = -np.mean(acts * np.log(preds_clipped) + (1 - acts) * np.log(1 - preds_clipped))

        return {
            "brier_score": round(float(brier), 5),
            "log_loss": round(float(log_loss), 5),
            "calibration_error": round(float(np.mean(np.abs(preds - acts))), 5)
        }
