-- ==============================================================================
-- FINAL FIX: TOPUP TRIGGER & REALTIME
-- ==============================================================================

BEGIN;

-- 1. Enable Realtime for WORKSHOPS table (so dashboard updates automatically)
-- Check if publication exists, if not create/alter.
-- Supabase default publication is 'supabase_realtime'.
ALTER PUBLICATION supabase_realtime ADD TABLE public.workshops;

-- 2. RESET Trigger & Function (Clean Slate)
DROP TRIGGER IF EXISTS on_topup_paid ON public.topup_transactions;
DROP FUNCTION IF EXISTS public.handle_topup_balance_update();

-- 3. Create Robust Function
CREATE OR REPLACE FUNCTION public.handle_topup_balance_update()
RETURNS TRIGGER AS $$
DECLARE
    v_workshop_id UUID;
    v_amount NUMERIC;
BEGIN
    -- Determine if this is a "Payment Success" event
    -- Case 1: UPDATE from Pending -> Paid
    -- Case 2: INSERT as Paid (Direct)
    
    IF (TG_OP = 'UPDATE' AND NEW.status = 'paid' AND OLD.status <> 'paid') OR
       (TG_OP = 'INSERT' AND NEW.status = 'paid') THEN
        
        v_amount := NEW.amount;
        
        -- Strategy A: Use workshop_id from transaction
        IF NEW.workshop_id IS NOT NULL THEN
            v_workshop_id := NEW.workshop_id;
        ELSE
            -- Strategy B: Fallback to Owner's Workshop
            SELECT workshop_id INTO v_workshop_id
            FROM public.users 
            WHERE id = NEW.owner_id;
        END IF;

        -- Execute Balance Update
        IF v_workshop_id IS NOT NULL THEN
            UPDATE public.workshops
            SET balance = COALESCE(balance, 0) + v_amount
            WHERE id = v_workshop_id;
        END IF;
        
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Create Trigger (Handle INSERT and UPDATE)
CREATE TRIGGER on_topup_paid
AFTER INSERT OR UPDATE ON public.topup_transactions
FOR EACH ROW
EXECUTE FUNCTION public.handle_topup_balance_update();

-- 5. Reload Schema
NOTIFY pgrst, 'reload schema';

COMMIT;
