-- DIAGNOSTIC: Check 5 most recent topup transactions
SELECT 
    id,
    created_at,
    amount,
    status,
    payment_method,
    workshop_id,
    owner_id,
    is_processed -- Check if this flag is interfering (if column still exists)
FROM 
    public.topup_transactions
ORDER BY 
    created_at DESC
LIMIT 5;

-- Also check the workshop balance
SELECT id, name, balance FROM public.workshops LIMIT 5;
