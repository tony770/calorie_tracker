-- The exercise catalog (ticket 09). One table holds both kinds of exercise:
--   global: owner_id IS NULL, seeded below, visible to every user, changed only by migrations;
--   own:    owner_id is the user who created it, visible to that user only.
-- Sets will reference exercises by id, so "last session" and PRs never depend on spelling (story 47).
CREATE TABLE exercises (
    id                   bigint  GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    owner_id             bigint  REFERENCES users (id) ON DELETE CASCADE,
    name                 text    NOT NULL CHECK (name = btrim(name) AND length(name) BETWEEN 1 AND 80),
    -- weighted: weight is the load; bodyweight: reps with optional added weight; dumbbell: weight per hand.
    type                 text    NOT NULL CHECK (type IN ('weighted', 'bodyweight', 'dumbbell')),
    -- Null means the app's default rest (2:00).
    default_rest_seconds integer CHECK (default_rest_seconds BETWEEN 15 AND 900)
);

-- One exercise per name, ignoring case: among the global exercises, and among each user's own.
-- A partial index is a unique index over only the rows its WHERE matches. An own exercise named
-- like a global one is refused by the service, since an index can't compare the two groups.
CREATE UNIQUE INDEX exercises_global_name ON exercises (lower(name)) WHERE owner_id IS NULL;
CREATE UNIQUE INDEX exercises_own_name ON exercises (owner_id, lower(name)) WHERE owner_id IS NOT NULL;

-- The starter catalog. Machines and cables count as weighted: the weight is the stack's.
INSERT INTO exercises (name, type) VALUES
    ('Bench press', 'weighted'),
    ('Incline bench press', 'weighted'),
    ('Close-grip bench press', 'weighted'),
    ('Overhead press', 'weighted'),
    ('Back squat', 'weighted'),
    ('Front squat', 'weighted'),
    ('Deadlift', 'weighted'),
    ('Romanian deadlift', 'weighted'),
    ('Sumo deadlift', 'weighted'),
    ('Barbell row', 'weighted'),
    ('Hip thrust', 'weighted'),
    ('Barbell curl', 'weighted'),
    ('Leg press', 'weighted'),
    ('Leg extension', 'weighted'),
    ('Leg curl', 'weighted'),
    ('Calf raise', 'weighted'),
    ('Lat pulldown', 'weighted'),
    ('Seated cable row', 'weighted'),
    ('Cable fly', 'weighted'),
    ('Face pull', 'weighted'),
    ('Triceps pushdown', 'weighted'),
    ('Chest press machine', 'weighted'),
    ('Dumbbell bench press', 'dumbbell'),
    ('Incline dumbbell press', 'dumbbell'),
    ('Dumbbell shoulder press', 'dumbbell'),
    ('Dumbbell row', 'dumbbell'),
    ('Dumbbell curl', 'dumbbell'),
    ('Hammer curl', 'dumbbell'),
    ('Lateral raise', 'dumbbell'),
    ('Dumbbell fly', 'dumbbell'),
    ('Goblet squat', 'dumbbell'),
    ('Dumbbell lunge', 'dumbbell'),
    ('Bulgarian split squat', 'dumbbell'),
    ('Overhead triceps extension', 'dumbbell'),
    ('Pull-up', 'bodyweight'),
    ('Chin-up', 'bodyweight'),
    ('Dip', 'bodyweight'),
    ('Push-up', 'bodyweight'),
    ('Inverted row', 'bodyweight'),
    ('Hanging leg raise', 'bodyweight'),
    ('Back extension', 'bodyweight');
