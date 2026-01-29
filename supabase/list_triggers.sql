-- DIAGNOSTIC: List all triggers on topup_transactions
SELECT 
    trigger_name,
    event_manipulation,
    action_timing
FROM 
    information_schema.triggers
WHERE 
    event_object_table = 'topup_transactions';
