-- Database Trigger to Auto-Deduct Transaction Fee (500)
-- Run this in Supabase SQL Editor

-- 1. Create the Function
CREATE OR REPLACE FUNCTION public.handle_transaction_fee() 
RETURNS TRIGGER AS $$
BEGIN
    -- Only deduct if status passes to 'paid' (and wasn't already paid)
    -- This handles both POS (direct insert as paid) and Kitchen/Staff flow (update to paid)
    
    IF (TG_OP = 'INSERT' AND NEW.status = 'paid') OR 
       (TG_OP = 'UPDATE' AND NEW.status = 'paid' AND (OLD.status IS NULL OR OLD.status != 'paid')) THEN
        
        -- Deduct 500 from the user's balance
        UPDATE public.users 
        SET balance = COALESCE(balance, 0) - 500
        WHERE id = NEW.owner_id;
        
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Create the Trigger on transactions table
DROP TRIGGER IF EXISTS on_transaction_paid ON public.transactions;

CREATE TRIGGER on_transaction_paid
AFTER INSERT OR UPDATE ON public.transactions
FOR EACH ROW
EXECUTE FUNCTION public.handle_transaction_fee();
