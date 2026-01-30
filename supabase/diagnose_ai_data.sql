
-- Check Transactions
SELECT 'TRANSACTIONS' as table_name, count(*) FROM transactions;
SELECT status, count(*) FROM transactions GROUP BY status;
SELECT created_at FROM transactions ORDER BY created_at DESC LIMIT 5;

-- Check Products
SELECT 'PRODUCTS' as table_name, count(*) FROM products;

-- Check Workshops
SELECT id, name FROM workshops;

-- Check User
SELECT id, name, workshop_id FROM users;
