-- ==============================================================================
-- EMERGENCY FIX: TOPUP DOUBLE BALANCE (FINAL)
-- ==============================================================================
-- This script completely WIPES any existing TopUp triggers and re-installs
-- the Idempotent (Safe) version. It also fixes old data.
-- ==============================================================================

BEGIN;

-- 1. DROP EVERYTHING RELATED (To be absolutely sure)
DROP TRIGGER IF EXISTS on_topup_paid ON public.topup_transactions;
DROP TRIGGER IF EXISTS on_topup_paid_v2 ON public.topup_transactions;
DROP FUNCTION IF EXISTS public.handle_topup_balance_update();
DROP FUNCTION IF EXISTS public.handle_topup_balance_update_v2();

-- 2. ENSURE COLUMN EXISTS
ALTER TABLE public.topup_transactions 
ADD COLUMN IF NOT EXISTS is_processed BOOLEAN DEFAULT FALSE;

-- 3. BACKFILL EXISTING DATA
-- Mark all ALREADY PAID transactions as processed to prevent future double counting
UPDATE public.topup_transactions 
SET is_processed = TRUE 
WHERE status = 'paid' AND is_processed IS FALSE;

-- 4. CREATE SAFE TRIGGER FUNCTION (BEFORE UPDATE)
CREATE OR REPLACE FUNCTION public.handle_safe_topup_update()
RETURNS TRIGGER AS $$
DECLARE
    v_workshop_id UUID;
BEGIN
    -- LOGIC: Only proceed if Paying NOW and NOT processed yet
    IF NEW.status = 'paid' AND NEW.is_processed IS FALSE THEN
        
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
            
            -- LOCK IT
            NEW.is_processed := TRUE; 
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. ATTACH TRIGGER
CREATE TRIGGER trigger_safe_topup_update
BEFORE INSERT OR UPDATE ON public.topup_transactions
FOR EACH ROW
EXECUTE FUNCTION public.handle_safe_topup_update();

-- 6. NOTIFY
NOTIFY pgrst, 'reload schema';

COMMIT;
