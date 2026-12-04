-- =============================================================================
-- EuroPass Idiomas - Exercicios Personalizados por Aluno ou Globais (Professor)
-- =============================================================================

ALTER TABLE exercises
    ADD COLUMN IF NOT EXISTS target_student_id UUID REFERENCES users(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS created_by_teacher_id UUID REFERENCES users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_exercises_target_student ON exercises(target_student_id);
