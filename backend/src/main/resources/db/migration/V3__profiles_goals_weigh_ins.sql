-- A user's profile, created by onboarding. A user is "onboarded" once this row exists.
-- Storage is metric whatever the display units (ADR-0009); the client converts for display.
CREATE TABLE profiles (
    user_id          bigint       PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    display_units    text         NOT NULL CHECK (display_units IN ('metric', 'imperial')),
    height_cm        numeric(4,1) NOT NULL CHECK (height_cm > 0),
    -- IANA name such as 'America/New_York'; the server validates it, it never derives a day from it.
    time_zone        text         NOT NULL,
    protein_target_g integer      CHECK (protein_target_g > 0),
    created_at       timestamptz  NOT NULL DEFAULT now()
);

-- Calorie goal history (ADR-0010). The goal for local date D is the row with the latest
-- effective_from on or before D, so changing the goal never rewrites past days.
-- One row per (user, date): changing the goal twice in a day keeps only the last value.
CREATE TABLE calorie_goals (
    user_id        bigint  NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    effective_from date    NOT NULL,
    calorie_goal   integer NOT NULL CHECK (calorie_goal > 0),
    PRIMARY KEY (user_id, effective_from)
);

-- Body-weight readings (ADR-0008, ADR-0009). One per local date; ticket 07 adds replace/edit.
CREATE TABLE weigh_ins (
    id         bigint       GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    bigint       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    local_date date         NOT NULL,
    logged_at  timestamptz  NOT NULL,
    weight_kg  numeric(7,3) NOT NULL CHECK (weight_kg > 0),
    UNIQUE (user_id, local_date)
);
