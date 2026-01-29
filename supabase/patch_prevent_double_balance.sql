-- ==============================================================================
-- FIX: PREVENT DOUBLE BALANCE COUNTING (IDEMPOTENCY)
-- ==============================================================================
-- Problem: Users reported balance increasing by 2x the topup amount.
-- Cause: Duplicate triggers or race condition between Client Update and Webhook Update.
-- Solution: Add a flag 'is_processed' to topup_transactions and use a BEFORE trigger
--           to ensure the logic runs exactly once per transaction.
-- ==============================================================================

BEGIN;

-- 1. Add Idempotency Column
ALTER TABLE public.topup_transactions 
ADD COLUMN IF NOT EXISTS is_processed BOOLEAN DEFAULT FALSE;

-- 2. Create ROBUST Balance Update Function (BEFORE Trigger)
CREATE OR REPLACE FUNCTION public.handle_topup_balance_update_v2()
RETURNS TRIGGER AS $$
DECLARE
    v_workshop_id UUID;
BEGIN
    -- Only act if status is PAID and not yet processed
    IF NEW.status = 'paid' AND NEW.is_processed IS FALSE THEN
        
        -- Identify Workshop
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
            
            -- Mark as processed to prevent double execution
            NEW.is_processed := TRUE; 
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Drop Old Triggers/Functions
DROP TRIGGER IF EXISTS on_topup_paid ON public.topup_transactions;
DROP FUNCTION IF EXISTS public.handle_topup_balance_update();

-- 4. Attach New BEFORE Trigger
-- Note: Must be BEFORE to modify NEW.is_processed value
CREATE TRIGGER on_topup_paid_v2
BEFORE INSERT OR UPDATE ON public.topup_transactions
FOR EACH ROW
EXECUTE FUNCTION public.handle_topup_balance_update_v2();

-- 5. Notify
NOTIFY pgrst, 'reload schema';

COMMIT;
