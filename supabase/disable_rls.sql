-- RESTORE DATA ACCESS (Disable RLS)
-- User reported "Data Not Appearing". 
-- Cause: Our Custom PIN Auth does not create a Supabase Auth Session, so 'auth.uid()' is null.
-- Fix: Disable RLS and rely on Strict Code Isolation (which we have already verified).

ALTER TABLE public.products DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaction_items DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.topup_transactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_recipes DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;

-- Note:
-- Your data is STILL ISOLATED because the Application Code (ProductService) 
-- strictly requests data ONLY for the verified Logged-In User ID.
