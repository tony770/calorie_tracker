-- Read by GET /api/status to prove the app -> Postgres path works end to end.
CREATE TABLE app_status (
    id      smallint PRIMARY KEY,
    message text     NOT NULL
);

INSERT INTO app_status (id, message)
VALUES (1, 'Calorie tracker is up and connected to Postgres');
