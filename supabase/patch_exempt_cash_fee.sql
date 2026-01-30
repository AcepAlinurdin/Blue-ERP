-- PATCH: Exempt 'cash' transactions from 500 IDR fee
-- This replaces the handle_transaction_fee function to check payment_method.

CREATE OR REPLACE FUNCTION public.handle_transaction_fee() 
RETURNS TRIGGER AS $$
BEGIN
    -- Only deduct if status passes to 'paid' AND payment_method is NOT 'cash'
    -- (Cash transactions are assumed to not consume Token Balance)
    
    IF (
        (TG_OP = 'INSERT' AND NEW.status = 'paid') OR 
        (TG_OP = 'UPDATE' AND NEW.status = 'paid' AND (OLD.status IS NULL OR OLD.status != 'paid'))
    ) AND (NEW.payment_method IS DISTINCT FROM 'cash') THEN
        
        -- Deduct 500 from the user's balance
        -- Determine who to deduct from: owner_id or via workshop_id links
        -- Assuming owner_id is reliable on transaction
        
        UPDATE public.users 
        SET balance = COALESCE(balance, 0) - 500
        WHERE id = NEW.owner_id;
        
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Reload Schema to apply changes immediately
NOTIFY pgrst, 'reload schema';
