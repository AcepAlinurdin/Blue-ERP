-- ==============================================================================
-- FIX: ROBUST TOPUP TRIGGER
-- ==============================================================================

BEGIN;

-- 1. Add workshop_id to topup_transactions if not exists
ALTER TABLE public.topup_transactions 
ADD COLUMN IF NOT EXISTS workshop_id UUID REFERENCES public.workshops(id);

-- 2. Backfill workshop_id for existing transactions (Best Effort)
UPDATE public.topup_transactions t
SET workshop_id = u.workshop_id
FROM public.users u
WHERE t.owner_id = u.id
AND t.workshop_id IS NULL;

-- 3. Update the Trigger Function to use NEW.workshop_id
CREATE OR REPLACE FUNCTION public.handle_topup_balance_update()
RETURNS TRIGGER AS $$
BEGIN
    -- Only proceed if status changed to 'paid'
    IF NEW.status = 'paid' AND OLD.status <> 'paid' THEN
        
        -- Use workshop_id directly from the transaction
        IF NEW.workshop_id IS NOT NULL THEN
            UPDATE public.workshops
            SET balance = COALESCE(balance, 0) + NEW.amount
            WHERE id = NEW.workshop_id;
            
            RAISE NOTICE 'Updated balance for workshop % by %', NEW.workshop_id, NEW.amount;
        ELSE
            -- FALLBACK: Try to find via owner_id if workshop_id is missing
            UPDATE public.workshops
            SET balance = COALESCE(balance, 0) + NEW.amount
            WHERE id = (SELECT workshop_id FROM public.users WHERE id = NEW.owner_id);
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Reload Schema
NOTIFY pgrst, 'reload schema';

COMMIT;
