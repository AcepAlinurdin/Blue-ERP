-- ==============================================================================
-- RESTORE STANDARD TRIGGER (AFTER REMOVING DUPLICATES)
-- ==============================================================================
-- We confirmed the "Double Balance" was caused by a duplicate trigger ('on_topup_success').
-- Now that we removed it, we can go back to the STANDARD, SIMPLE trigger 
-- to ensure the balance updates reliably (resolving the "not updating" issue).
-- ==============================================================================

BEGIN;

-- 1. CLEANUP: REMOVE ALL COMPLEX/SAFE TRIGGERS
DROP TRIGGER IF EXISTS trigger_safe_topup_update ON public.topup_transactions;
DROP FUNCTION IF EXISTS public.handle_safe_topup_update();

-- 2. CLEANUP: REMOVE ANY GHOST TRIGGERS (Just to be safe)
DROP TRIGGER IF EXISTS on_topup_success ON public.topup_transactions;
DROP FUNCTION IF EXISTS public.handle_topup_success();

-- 3. STANDARD TRIGGER FUNCTION (Simple & Reliable)
CREATE OR REPLACE FUNCTION public.handle_topup_balance_update_standard()
RETURNS TRIGGER AS $$
DECLARE
    v_workshop_id UUID;
BEGIN
    -- Only run when status changes to 'paid'
    IF NEW.status = 'paid' AND OLD.status <> 'paid' THEN
        
        -- Logic: Get Workshop ID
        IF NEW.workshop_id IS NOT NULL THEN
            v_workshop_id := NEW.workshop_id;
        ELSE
            SELECT workshop_id INTO v_workshop_id FROM public.users WHERE id = NEW.owner_id;
        END IF;

        -- Logic: Add Balance
        IF v_workshop_id IS NOT NULL THEN
            UPDATE public.workshops
            SET balance = COALESCE(balance, 0) + NEW.amount
            WHERE id = v_workshop_id;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. ATTACH TRIGGER
DROP TRIGGER IF EXISTS on_topup_paid_standard ON public.topup_transactions;
CREATE TRIGGER on_topup_paid_standard
AFTER UPDATE ON public.topup_transactions
FOR EACH ROW
EXECUTE FUNCTION public.handle_topup_balance_update_standard();

-- 5. RELOAD
NOTIFY pgrst, 'reload schema';

COMMIT;
