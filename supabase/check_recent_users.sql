-- DIAGNOSE RECENT USERS
SELECT 
    u.id as user_id, 
    u.name as user_name, 
    u.phone, 
    u.role, 
    u.workshop_id,
    w.name as workshop_name,
    w.balance as workshop_balance
FROM public.users u
LEFT JOIN public.workshops w ON u.workshop_id = w.id
ORDER BY u.created_at DESC
LIMIT 3;
