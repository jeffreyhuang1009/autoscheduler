/* ─────────────────────────────────────────────────────────────
   LABELS  – one-per-item “calendar colour”
   ─────────────────────────────────────────────────────────── */
CREATE TABLE labels (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name          TEXT NOT NULL,
    color_hex     TEXT,                         -- e.g. '#FF6B6B'
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(user_id, name)                       -- label names unique per user
);

/* ─────────────────────────────────────────────────────────────
   PROJECTS  – ordered containers of tasks/events
   ─────────────────────────────────────────────────────────── */
CREATE TABLE projects (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name              TEXT NOT NULL,
    description       TEXT,
    default_label_id  UUID NULL REFERENCES labels(id) ON DELETE SET NULL,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

/* ─────────────────────────────────────────────────────────────
   EVENTS  – tasks *and* calendar events live here
   ─────────────────────────────────────────────────────────── */
CREATE TABLE events (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    -- Core details
    title            TEXT NOT NULL,
    description      TEXT,

    -- Timing: choose one of the two patterns below
    start_at         TIMESTAMPTZ NULL,          -- NULL → unscheduled task
    end_at           TIMESTAMPTZ NULL,
    due_at           TIMESTAMPTZ NULL,          -- for deadline-style tasks
    duration_minutes INT,                       -- handy for autoscheduler

    -- Behaviour flags
    is_fixed         BOOLEAN NOT NULL DEFAULT FALSE,  -- immovable when true

    -- Organisation
    project_id       UUID NULL REFERENCES projects(id) ON DELETE SET NULL,
    sequence         INT NULL,                  -- ordering inside a project
    label_id         UUID NULL REFERENCES labels(id) ON DELETE SET NULL,

    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

----------------------------------------------------------------
-- Housekeeping: keep updated_at fresh on UPDATE
----------------------------------------------------------------
CREATE OR REPLACE FUNCTION touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to every new table
CREATE TRIGGER trg_labels_touch
BEFORE UPDATE ON labels
FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TRIGGER trg_projects_touch
BEFORE UPDATE ON projects
FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TRIGGER trg_events_touch
BEFORE UPDATE ON events
FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

----------------------------------------------------------------
-- Helpful indexes
----------------------------------------------------------------
CREATE INDEX idx_labels_user    ON labels(user_id);

CREATE INDEX idx_projects_user  ON projects(user_id);

CREATE INDEX idx_events_user    ON events(user_id);
CREATE INDEX idx_events_label   ON events(label_id);
CREATE INDEX idx_events_project ON events(project_id);

-- Fast lookup of scheduled items
CREATE INDEX idx_events_start   ON events(start_at)
    WHERE start_at IS NOT NULL; 