BEGIN;
ALTER TABLE offer.quizzes
  ADD COLUMN IF NOT EXISTS duration_minutes smallint CHECK (duration_minutes BETWEEN 1 AND 60),
  ADD COLUMN IF NOT EXISTS shuffle boolean NOT NULL DEFAULT false;
ALTER TABLE offer.questions ADD COLUMN IF NOT EXISTS position smallint NOT NULL DEFAULT 1;
ALTER TABLE offer.options ADD COLUMN IF NOT EXISTS position smallint NOT NULL DEFAULT 1;
ALTER TABLE offer.quiz_attempts
  ADD COLUMN IF NOT EXISTS attempt_number smallint NOT NULL DEFAULT 1 CHECK (attempt_number IN (1,2)),
  ADD COLUMN IF NOT EXISTS expires_at timestamptz NOT NULL DEFAULT (now() + interval '60 minutes'),
  ADD COLUMN IF NOT EXISTS motivation_message text CHECK (char_length(motivation_message) <= 1000);
CREATE UNIQUE INDEX IF NOT EXISTS uq_quiz_attempts_number
  ON offer.quiz_attempts (collaborator_id, quiz_id, attempt_number);
ALTER TABLE offer.applications ADD COLUMN IF NOT EXISTS retake_invited_at timestamptz;
ALTER TABLE offer.attempt_answers ADD COLUMN IF NOT EXISTS question_id uuid NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_attempt_answers_question
  ON offer.attempt_answers (quiz_attempt_id, question_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_options_question_id ON offer.options (question_id, id);
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_attempt_answers_question_option') THEN
    ALTER TABLE offer.attempt_answers ADD CONSTRAINT fk_attempt_answers_question_option
      FOREIGN KEY (question_id, option_id) REFERENCES offer.options (question_id, id);
  END IF;
END $$;
COMMIT;
