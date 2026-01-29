-- ==============================================================================
-- FINAL ROBUST FIX: HANDLE INSERT AND UPDATE
-- ==============================================================================
-- The previous test failed because it simulated an INSERT, but our trigger 
-- only listened to UPDATE.
-- This script replaces the trigger with one that handles BOTH cases correctly.
-- This ensures balance is added whether:
-- 1. Created as PENDING then Updated to PAID (Standard Flow)
-- 2. Created directly as PAID (Test/Admin Flow)
-- ==============================================================================

BEGIN;

-- 1. DROP OLD TRIGGERS
DROP TRIGGER IF EXISTS on_topup_paid_standard ON public.topup_transactions;
DROP FUNCTION IF EXISTS public.handle_topup_balance_update_standard();

-- 2. CREATE ROBUST FUNCTION
CREATE OR REPLACE FUNCTION public.handle_topup_balance_update_robust()
RETURNS TRIGGER AS $$
DECLARE
    v_workshop_id UUID;
BEGIN
    -- LOGIC: Check if it is a 'PAID' event
    -- Case A: INSERT (New transaction is already paid)
    -- Case B: UPDATE (Status changes from X to paid)
    IF (TG_OP = 'INSERT' AND NEW.status = 'paid') OR 
       (TG_OP = 'UPDATE' AND NEW.status = 'paid' AND OLD.status <> 'paid') THEN
        
        -- Get Workshop ID
        IF NEW.workshop_id IS NOT NULL THEN
            v_workshop_id := NEW.workshop_id;
        ELSE
            SELECT workshop_id INTO v_workshop_id FROM public.users WHERE id = NEW.owner_id;
        END IF;

        -- Update Balance
        IF v_workshop_id IS NOT NULL THEN
            UPDATE public.workshops
            SET balance = COALESCE(balance, 0) + NEW.amount
            WHERE id = v_workshop_id;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. ATTACH TRIGGER (INSERT OR UPDATE)
CREATE TRIGGER on_topup_paid_robust
AFTER INSERT OR UPDATE ON public.topup_transactions
FOR EACH ROW
EXECUTE FUNCTION public.handle_topup_balance_update_robust();

-- 4. RELOAD
NOTIFY pgrst, 'reload schema';

COMMIT;
