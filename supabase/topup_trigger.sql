-- Database Trigger to Auto-Update User Balance
-- Run this in Supabase SQL Editor

-- 1. Create the Function
CREATE OR REPLACE FUNCTION public.handle_topup_balance() 
RETURNS TRIGGER AS $$
BEGIN
    -- Only update if status passes to 'paid' (and wasn't already paid)
    IF NEW.status = 'paid' AND OLD.status != 'paid' THEN
        
        -- Increment the user's balance
        UPDATE public.users 
        SET balance = COALESCE(balance, 0) + NEW.amount
        WHERE id = NEW.owner_id;
        
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Create the Trigger on topup_transactions table
DROP TRIGGER IF EXISTS on_topup_paid ON public.topup_transactions;

CREATE TRIGGER on_topup_paid
AFTER UPDATE ON public.topup_transactions
FOR EACH ROW
EXECUTE FUNCTION public.handle_topup_balance();
