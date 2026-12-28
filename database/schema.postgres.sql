-- ====================================================================
-- Football Analytics & Statistical Engine - Production PostgreSQL Schema
-- Version 3.0 (Point-in-Time & Anti-Data Leakage)
-- ====================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Competitions & Seasons
CREATE TABLE IF NOT EXISTS competitions (
    competition_id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    country VARCHAR(50) NOT NULL,
    tier INT DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS seasons (
    season_id SERIAL PRIMARY KEY,
    competition_id INT REFERENCES competitions(competition_id),
    year_start INT NOT NULL,
    year_end INT NOT NULL,
    UNIQUE(competition_id, year_start)
);

-- 2. Teams, Players, Venues & Referees
CREATE TABLE IF NOT EXISTS teams (
    team_id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    short_code VARCHAR(10),
    country VARCHAR(50)
);

CREATE TABLE IF NOT EXISTS players (
    player_id SERIAL PRIMARY KEY,
    team_id INT REFERENCES teams(team_id),
    name VARCHAR(100) NOT NULL,
    position VARCHAR(20) NOT NULL -- GK, DEF, MID, FWD
);

CREATE TABLE IF NOT EXISTS venues (
    venue_id SERIAL PRIMARY KEY,
    name VARCHAR(100),
    city VARCHAR(50),
    capacity INT
);

CREATE TABLE IF NOT EXISTS referees (
    referee_id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    avg_yellows_per_match NUMERIC(4,2) DEFAULT 4.00,
    avg_reds_per_match NUMERIC(4,3) DEFAULT 0.15
);

-- 3. Matches, Lineups, Injuries & Suspensions
CREATE TABLE IF NOT EXISTS matches (
    match_id SERIAL PRIMARY KEY,
    season_id INT REFERENCES seasons(season_id),
    home_team_id INT REFERENCES teams(team_id),
    away_team_id INT REFERENCES teams(team_id),
    venue_id INT REFERENCES venues(venue_id),
    referee_id INT REFERENCES referees(referee_id),
    match_timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    status VARCHAR(30) DEFAULT 'SCHEDULED', -- SCHEDULED, LIVE, FINISHED, ABORTED
    home_score INT DEFAULT 0,
    away_score INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS lineups (
    lineup_id SERIAL PRIMARY KEY,
    match_id INT REFERENCES matches(match_id),
    team_id INT REFERENCES teams(team_id),
    player_id INT REFERENCES players(player_id),
    is_starter BOOLEAN DEFAULT TRUE,
    minute_in INT DEFAULT 0,
    minute_out INT DEFAULT 90
);

CREATE TABLE IF NOT EXISTS injuries (
    injury_id SERIAL PRIMARY KEY,
    player_id INT REFERENCES players(player_id),
    start_date DATE NOT NULL,
    expected_return DATE,
    severity VARCHAR(30)
);

CREATE TABLE IF NOT EXISTS suspensions (
    suspension_id SERIAL PRIMARY KEY,
    player_id INT REFERENCES players(player_id),
    match_id INT REFERENCES matches(match_id),
    reason VARCHAR(50) NOT NULL
);

-- 4. Point-in-Time Event Stream & Snapshots
CREATE TABLE IF NOT EXISTS match_events (
    event_id BIGSERIAL PRIMARY KEY,
    match_id INT REFERENCES matches(match_id),
    event_timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    received_timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    revision INT DEFAULT 1,
    source VARCHAR(50) NOT NULL,
    event_type VARCHAR(50) NOT NULL, -- GOAL, CORNER, YELLOW_CARD, RED_CARD, SHOT, FOUL
    team_id INT REFERENCES teams(team_id),
    player_id INT REFERENCES players(player_id),
    minute INT NOT NULL,
    extra_minute INT DEFAULT 0,
    details JSONB
);

CREATE TABLE IF NOT EXISTS match_snapshots (
    snapshot_id BIGSERIAL PRIMARY KEY,
    match_id INT REFERENCES matches(match_id),
    snapshot_timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    received_timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    revision INT DEFAULT 1,
    minute INT NOT NULL,
    home_possession NUMERIC(5,2),
    away_possession NUMERIC(5,2),
    home_xg NUMERIC(5,3) DEFAULT 0.0,
    away_xg NUMERIC(5,3) DEFAULT 0.0,
    home_corners INT DEFAULT 0,
    away_corners INT DEFAULT 0,
    home_yellows INT DEFAULT 0,
    away_yellows INT DEFAULT 0,
    is_live_data_clean BOOLEAN DEFAULT TRUE,
    missing_flag BOOLEAN DEFAULT FALSE
);

-- 5. Statistics (Team, Player, Referee, Weather)
CREATE TABLE IF NOT EXISTS team_statistics (
    stat_id SERIAL PRIMARY KEY,
    team_id INT REFERENCES teams(team_id),
    match_id INT REFERENCES matches(match_id),
    load_7_days INT DEFAULT 0,
    load_14_days INT DEFAULT 0,
    league_position INT,
    form_last_5 VARCHAR(10),
    travel_distance_km NUMERIC(7,2) DEFAULT 0.0
);

CREATE TABLE IF NOT EXISTS player_statistics (
    stat_id SERIAL PRIMARY KEY,
    player_id INT REFERENCES players(player_id),
    match_id INT REFERENCES matches(match_id),
    fatigue_index NUMERIC(4,2) DEFAULT 0.0,
    rating_avg NUMERIC(4,2)
);

CREATE TABLE IF NOT EXISTS referee_statistics (
    stat_id SERIAL PRIMARY KEY,
    referee_id INT REFERENCES referees(referee_id),
    match_id INT REFERENCES matches(match_id),
    strictness_score NUMERIC(4,2)
);

CREATE TABLE IF NOT EXISTS weather_snapshots (
    weather_id SERIAL PRIMARY KEY,
    match_id INT REFERENCES matches(match_id),
    temperature_c NUMERIC(4,1),
    precipitation_mm NUMERIC(5,2),
    wind_speed_kmh NUMERIC(5,2),
    condition VARCHAR(50)
);

-- 6. Models, Predictions, Results & Logs
CREATE TABLE IF NOT EXISTS model_versions (
    model_version_id SERIAL PRIMARY KEY,
    model_name VARCHAR(50) NOT NULL, -- POISSON_GOALS, NEGBIN_CORNERS, HAZARD_CARDS
    version_tag VARCHAR(20) NOT NULL,
    parameters JSONB,
    trained_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS model_predictions (
    prediction_id BIGSERIAL PRIMARY KEY,
    match_id INT REFERENCES matches(match_id),
    model_version_id INT REFERENCES model_versions(model_version_id),
    prediction_timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    market_type VARCHAR(50) NOT NULL, -- CORNERS_OVER_8.5, GOALS_OVER_2.5, CARDS_OVER_4.5
    calibrated_probability NUMERIC(5,4) NOT NULL,
    expected_value NUMERIC(5,3),
    abstain_flag BOOLEAN DEFAULT FALSE,
    abstain_reason VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS prediction_results (
    result_id SERIAL PRIMARY KEY,
    prediction_id BIGINT REFERENCES model_predictions(prediction_id) UNIQUE,
    actual_outcome BOOLEAN NOT NULL,
    brier_score NUMERIC(6,5),
    log_loss NUMERIC(6,5),
    settled_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS data_sources (
    source_id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    api_endpoint VARCHAR(255),
    rate_limit_per_min INT DEFAULT 60,
    is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS data_quality_logs (
    log_id BIGSERIAL PRIMARY KEY,
    source_id INT REFERENCES data_sources(source_id),
    match_id INT REFERENCES matches(match_id),
    log_timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    error_message TEXT,
    delay_seconds INT,
    missing_fields_flag BOOLEAN DEFAULT FALSE
);

-- Indexes for Point-in-Time queries & Leakage Prevention
CREATE INDEX IF NOT EXISTS idx_events_match_time ON match_events(match_id, event_timestamp);
CREATE INDEX IF NOT EXISTS idx_snapshots_match ON match_snapshots(match_id, snapshot_timestamp);
CREATE INDEX IF NOT EXISTS idx_predictions_market ON model_predictions(match_id, market_type);
