-- ==============================================================================
-- ENABLE REALTIME FOR WORKSHOPS
-- ==============================================================================
-- Required for the Dashboard to update Balance instantly without refresh.
-- By default, Supabase does not broadcast table changes to clients.
-- We must add the table to the 'supabase_realtime' publication.
-- ==============================================================================

BEGIN;

-- 1. Add 'workshops' table to the realtime publication
-- (Using 'alter publication' is the standard way in Postgres/Supabase)
ALTER PUBLICATION supabase_realtime ADD TABLE public.workshops;

-- 2. Verify RLS (Just in case)
-- Realtime respects RLS. We previously opened this, but let's be sure.
-- (No action needed if patch_ultimate_permissions.sql was run, but this is safe)
ALTER TABLE public.workshops ENABLE ROW LEVEL SECURITY;

-- 3. RELOAD SCHEMA
NOTIFY pgrst, 'reload schema';

COMMIT;
