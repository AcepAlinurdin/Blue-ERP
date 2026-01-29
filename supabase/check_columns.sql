-- CHECK COLUMNS in workshops
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'workshops';

-- CHECK COLUMNS in topup_transactions
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'topup_transactions';
