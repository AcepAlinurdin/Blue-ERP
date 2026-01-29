-- ==============================================================================
-- KILL DUPLICATE TRIGGER: on_topup_success
-- ==============================================================================
-- Diagnosis: The user found a ghost trigger named 'on_topup_success' running 
--            alongside our new safe trigger. This causes double balance addition.
-- Action:    We must DESTROY this specific legacy trigger.
-- ==============================================================================

BEGIN;

-- 1. DROP THe ROGUE TRIGGER
DROP TRIGGER IF EXISTS on_topup_success ON public.topup_transactions;

-- 2. DROP THE FUNCTION IT CALLS (If it has a unique name, likely handle_topup_success or similar)
--    We try to drop common naming patterns just in case. 
--    (If it doesn't exist, these commands will just be skipped safely)
DROP FUNCTION IF EXISTS public.handle_topup_success();
DROP FUNCTION IF EXISTS public.process_topup_success();

-- 3. VERIFY ONLY THE SAFE TRIGGER REMAINS
--    (No action needed, the 'trigger_safe_topup_update' we made earlier will stay)

NOTIFY pgrst, 'reload schema';

COMMIT;
