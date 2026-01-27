-- Enable Row Level Security (RLS) on all tables to ensure strict data isolation.
-- Run this script in your Supabase SQL Editor.

-- 1. Enable RLS on tables
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaction_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topup_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- 2. Drop existing policies to avoid conflicts (optional but recommended for clean slate)
DROP POLICY IF EXISTS "Users can only see own products" ON public.products;
DROP POLICY IF EXISTS "Users can only see own transactions" ON public.transactions;
DROP POLICY IF EXISTS "Users can see items of own transactions" ON public.transaction_items;
DROP POLICY IF EXISTS "Users can see own topups" ON public.topup_transactions;
DROP POLICY IF EXISTS "Users can see own recipes" ON public.product_recipes;
DROP POLICY IF EXISTS "Users can see own profile" ON public.users;

-- 3. Create Strict Policies

-- PRODUCTS: Only owner can see/edit
CREATE POLICY "Users can only see own products" ON public.products
FOR ALL USING (owner_id = auth.uid());

-- TRANSACTIONS: Only owner can see/edit
CREATE POLICY "Users can only see own transactions" ON public.transactions
FOR ALL USING (owner_id = auth.uid());

-- TRANSACTION ITEMS: Access based on parent transaction ownership
CREATE POLICY "Users can see items of own transactions" ON public.transaction_items
FOR ALL USING (
  exists (
    select 1 from public.transactions
    where transactions.id = transaction_items.transaction_id
    and transactions.owner_id = auth.uid()
  )
);

-- TOPUP TRANSACTIONS
CREATE POLICY "Users can see own topups" ON public.topup_transactions
FOR ALL USING (owner_id = auth.uid());

-- PRODUCT RECIPES
CREATE POLICY "Users can see own recipes" ON public.product_recipes
FOR ALL USING (
  exists (
    select 1 from public.products
    where products.id = product_recipes.product_id
    and products.owner_id = auth.uid()
  )
);

-- USERS (Profile)
CREATE POLICY "Users can see own profile" ON public.users
FOR ALL USING (id = auth.uid());
