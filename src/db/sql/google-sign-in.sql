-- Google sign-in. Run once on an existing database BEFORE deploying the code that uses it
-- (Neon console > SQL Editor). It only relaxes two columns and adds an empty one, so no row changes,
-- the version already live keeps working, and running it twice is harmless.
-- A new, empty database does not need this: `npm run db:push` creates everything.
BEGIN;
ALTER TABLE users ALTER COLUMN github_id DROP NOT NULL;
ALTER TABLE users ALTER COLUMN github_login DROP NOT NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS google_id text;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_google_id_unique') THEN
    ALTER TABLE users ADD CONSTRAINT users_google_id_unique UNIQUE (google_id);
  END IF;
END $$;
COMMIT;
