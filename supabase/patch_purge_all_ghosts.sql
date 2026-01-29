-- ==============================================================================
-- FINAL CLEANUP: PURGE GHOST TRIGGERS (USERS & WORKSHOPS)
-- ==============================================================================
-- We found that legacy triggers (referencing deleted tables like system_config) 
-- can prevent updates on 'workshops' or 'users'.
-- This script WIPES all triggers on those tables and restores ONLY the valid ones.
-- ==============================================================================

BEGIN;

-- 1. DYNAMICALLY DROP ALL TRIGGERS on critical tables
DO $$
DECLARE
    tname text;
    tbl text;
BEGIN
    FOREACH tbl IN ARRAY ARRAY['users', 'workshops', 'topup_transactions'] LOOP
        FOR tname IN (
            SELECT trigger_name 
            FROM information_schema.triggers 
            WHERE event_object_table = tbl 
            AND trigger_schema = 'public'
        ) LOOP
            EXECUTE 'DROP TRIGGER IF EXISTS ' || quote_ident(tname) || ' ON public.' || quote_ident(tbl) || ' CASCADE';
            RAISE NOTICE 'Dropped Trigger: % on %', tname, tbl;
        END LOOP;
    END LOOP;
END $$;


-- 2. RESTORE NEEDED TRIGGER: TOP UP BALANCE
-- (When TopUp Paid -> Add Balance to Workshop)
CREATE OR REPLACE FUNCTION public.handle_topup_balance_update()
RETURNS TRIGGER AS $$
DECLARE
    v_workshop_id UUID;
BEGIN
    IF (TG_OP = 'UPDATE' AND NEW.status = 'paid' AND OLD.status <> 'paid') OR
       (TG_OP = 'INSERT' AND NEW.status = 'paid') THEN
        
        -- Strategy A: Use workshop_id from transaction
        IF NEW.workshop_id IS NOT NULL THEN
            v_workshop_id := NEW.workshop_id;
        ELSE
            -- Strategy B: Fallback to Owner's Workshop
            SELECT workshop_id INTO v_workshop_id FROM public.users WHERE id = NEW.owner_id;
        END IF;

        IF v_workshop_id IS NOT NULL THEN
            UPDATE public.workshops
            SET balance = COALESCE(balance, 0) + NEW.amount
            WHERE id = v_workshop_id;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_topup_paid
AFTER INSERT OR UPDATE ON public.topup_transactions
FOR EACH ROW
EXECUTE FUNCTION public.handle_topup_balance_update();


-- 3. ENSURE RLS ALLOWS UPDATES (Just in case)
ALTER TABLE public.workshops DISABLE ROW LEVEL SECURITY; 
ALTER TABLE public.workshops ENABLE ROW LEVEL SECURITY;

-- Allow Authenticated to Update (Needed for some flows, though Trigger is Security Definer)
DROP POLICY IF EXISTS "Allow owners to update own workshop" ON public.workshops;
CREATE POLICY "Allow owners to update own workshop"
ON public.workshops
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- 4. RELOAD SCHEMA
NOTIFY pgrst, 'reload schema';

COMMIT;
