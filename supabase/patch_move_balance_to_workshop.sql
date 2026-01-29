-- ==============================================================================
-- REFACTOR: MOVE BALANCE TO WORKSHOPS (SHARED QUOTA)
-- ==============================================================================

BEGIN;

-- 1. Add 'balance' column to WORKSHOPS table
ALTER TABLE public.workshops 
ADD COLUMN IF NOT EXISTS balance BIGINT DEFAULT 0;

-- 2. Migrate existing balance from OWNERS to their WORKSHOPS
-- We assume 1 Owner per Workshop for simplicity, or sum them up.
-- Logic: Update workshop balance = Owner's balance.
UPDATE public.workshops w
SET balance = u.balance
FROM public.users u
WHERE u.workshop_id = w.id 
AND u.role = 'owner';

-- 3. Create/Replace Trigger Function to Update Workshop Balance on TopUp
CREATE OR REPLACE FUNCTION public.handle_topup_balance_update()
RETURNS TRIGGER AS $$
DECLARE
    v_workshop_id UUID;
BEGIN
    -- Only proceed if status changed to 'paid'
    IF NEW.status = 'paid' AND OLD.status <> 'paid' THEN
        
        -- Find the Workshop ID of the user who did the TopUp
        SELECT workshop_id INTO v_workshop_id
        FROM public.users
        WHERE id = NEW.owner_id;

        IF v_workshop_id IS NOT NULL THEN
            -- Update Workshop Balance
            UPDATE public.workshops
            SET balance = balance + NEW.amount
            WHERE id = v_workshop_id;
            
            RAISE NOTICE 'Updated balance for workshop % by %', v_workshop_id, NEW.amount;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Create Trigger on topup_transactions
DROP TRIGGER IF EXISTS on_topup_paid ON public.topup_transactions;

CREATE TRIGGER on_topup_paid
AFTER UPDATE ON public.topup_transactions
FOR EACH ROW
EXECUTE FUNCTION public.handle_topup_balance_update();

-- 5. Grant Permissions (just to be safe)
GRANT SELECT, UPDATE ON public.workshops TO authenticated;
GRANT SELECT ON public.workshops TO anon; -- For Kitchen/Public Public checks

-- 6. Reload Schema
NOTIFY pgrst, 'reload schema';

COMMIT;
