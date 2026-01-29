-- ==============================================================================
-- FIX: DEDUCT FEE FROME WORKSHOP BALANCE (NOT USER)
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.handle_transaction_fee() 
RETURNS TRIGGER AS $$
BEGIN
    -- Only deduct if status passes to 'paid' (and wasn't already paid)
    IF (TG_OP = 'INSERT' AND NEW.status = 'paid') OR 
       (TG_OP = 'UPDATE' AND NEW.status = 'paid' AND (OLD.status IS NULL OR OLD.status != 'paid')) THEN
        
        -- Deduct 500 from the WORKSHOP balance
        -- We trust NEW.workshop_id exists because we enforce it in app logic
        IF NEW.workshop_id IS NOT NULL THEN
             UPDATE public.workshops 
             SET balance = COALESCE(balance, 0) - 500
             WHERE id = NEW.workshop_id;
        END IF;
        
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Re-apply trigger just to be sure (no change needed in trigger def, just function)
DROP TRIGGER IF EXISTS on_transaction_paid ON public.transactions;

CREATE TRIGGER on_transaction_paid
AFTER INSERT OR UPDATE ON public.transactions
FOR EACH ROW
EXECUTE FUNCTION public.handle_transaction_fee();

NOTIFY pgrst, 'reload schema';
