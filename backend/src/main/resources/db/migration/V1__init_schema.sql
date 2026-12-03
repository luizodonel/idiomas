-- =============================================================================
-- EuroPass Idiomas - Migracao Inicial (PostgreSQL 16 + TIMESTAMPTZ)
-- =============================================================================

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY,
    name VARCHAR(140) NOT NULL,
    email VARCHAR(180) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('STUDENT', 'TEACHER', 'ADMIN')),
    target_country VARCHAR(10) NOT NULL DEFAULT 'PT',
    timezone VARCHAR(64) NOT NULL DEFAULT 'America/Sao_Paulo',
    lesson_credits INTEGER NOT NULL DEFAULT 4,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

CREATE TABLE IF NOT EXISTS lesson_slots (
    id UUID PRIMARY KEY,
    teacher_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE'
        CHECK (status IN ('AVAILABLE', 'BOOKED', 'BLOCKED', 'COMPLETED', 'CANCELLED')),
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_slot_duration_50m CHECK (end_time > start_time)
);

CREATE INDEX IF NOT EXISTS idx_lesson_slots_teacher_time ON lesson_slots(teacher_id, start_time);
CREATE INDEX IF NOT EXISTS idx_lesson_slots_status_time ON lesson_slots(status, start_time);

CREATE TABLE IF NOT EXISTS bookings (
    id UUID PRIMARY KEY,
    slot_id UUID NOT NULL UNIQUE REFERENCES lesson_slots(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    meeting_link VARCHAR(300) NOT NULL,
    is_pre_lesson_completed BOOLEAN NOT NULL DEFAULT FALSE,
    cancellation_deadline TIMESTAMPTZ NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'CONFIRMED'
        CHECK (status IN ('CONFIRMED', 'CANCELLED', 'ATTENDED', 'MISSED')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bookings_student ON bookings(student_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);

CREATE TABLE IF NOT EXISTS post_lesson_tasks (
    id UUID PRIMARY KEY,
    booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(180) NOT NULL,
    description TEXT,
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_post_lesson_tasks_student ON post_lesson_tasks(student_id, completed);

CREATE TABLE IF NOT EXISTS modules (
    id UUID PRIMARY KEY,
    language VARCHAR(10) NOT NULL CHECK (language IN ('EN', 'PT_PT')),
    track VARCHAR(30) NOT NULL CHECK (track IN (
        'IMMIGRATION', 'HOUSING', 'BANKING', 'HEALTHCARE', 'WORK_CORPORATE', 'DAILY_ROUTINE'
    )),
    title VARCHAR(180) NOT NULL,
    description TEXT,
    order_index INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS exercises (
    id UUID PRIMARY KEY,
    module_id UUID NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
    type VARCHAR(30) NOT NULL CHECK (type IN (
        'SPEECH_PRONUNCIATION', 'ROLEPLAY_DECISION', 'BUREAUCRACY_READING', 'REGIONAL_VOCAB', 'EMAIL_DRAFT'
    )),
    title VARCHAR(180) NOT NULL,
    target_text TEXT,
    audio_prompt_url VARCHAR(400),
    options_json TEXT,
    metadata_json TEXT,
    order_index INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_exercises_module ON exercises(module_id, order_index);

CREATE TABLE IF NOT EXISTS student_progress (
    id UUID PRIMARY KEY,
    student_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
    accuracy_score NUMERIC(5,2) NOT NULL DEFAULT 0,
    fluency_score NUMERIC(5,2) NOT NULL DEFAULT 0,
    completeness_score NUMERIC(5,2) NOT NULL DEFAULT 0,
    raw_transcription TEXT,
    failed_words_json TEXT,
    audio_storage_url VARCHAR(500),
    completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_progress_student ON student_progress(student_id, completed_at DESC);
CREATE INDEX IF NOT EXISTS idx_student_progress_exercise ON student_progress(student_id, exercise_id);

CREATE TABLE IF NOT EXISTS srs_flashcards (
    id UUID PRIMARY KEY,
    student_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    card_front VARCHAR(240) NOT NULL,
    card_back TEXT NOT NULL,
    audio_url VARCHAR(400),
    interval_days INTEGER NOT NULL DEFAULT 1,
    repetition_count INTEGER NOT NULL DEFAULT 0,
    ease_factor DOUBLE PRECISION NOT NULL DEFAULT 2.5,
    next_review_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_srs_flashcards_due ON srs_flashcards(student_id, next_review_date);
