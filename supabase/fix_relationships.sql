-- ENFORCE DATA INTEGRITY (FK ONLY)
-- FIXED VERSION: Cleans up invalid/orphaned data BEFORE checking constraints.
-- Run this in Supabase SQL Editor.

-- 0. CLEANUP BAD DATA (Orphans)
-- Remove recipes pointing to deleted products/ingredients
DELETE FROM public.product_recipes
WHERE product_id NOT IN (SELECT id FROM public.products)
   OR ingredient_id NOT IN (SELECT id FROM public.products);

-- Remove transaction items pointing to deleted transactions
DELETE FROM public.transaction_items
WHERE transaction_id NOT IN (SELECT id FROM public.transactions);

-- Remove products pointing to deleted users
DELETE FROM public.products
WHERE owner_id NOT IN (SELECT id FROM public.users);

-- Remove transactions pointing to deleted users
DELETE FROM public.transactions
WHERE owner_id NOT IN (SELECT id FROM public.users);

-- 1. PRODUCTS Table
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS fk_products_owner;
ALTER TABLE public.products 
ADD CONSTRAINT fk_products_owner
FOREIGN KEY (owner_id) 
REFERENCES public.users(id)
ON DELETE CASCADE;

-- 2. TRANSACTIONS Table
ALTER TABLE public.transactions DROP CONSTRAINT IF EXISTS fk_transactions_owner;
ALTER TABLE public.transactions 
ADD CONSTRAINT fk_transactions_owner 
FOREIGN KEY (owner_id) 
REFERENCES public.users(id) 
ON DELETE CASCADE;

-- 3. TRANSACTION ITEMS Table
ALTER TABLE public.transaction_items DROP CONSTRAINT IF EXISTS fk_items_transaction;
ALTER TABLE public.transaction_items 
ADD CONSTRAINT fk_items_transaction
FOREIGN KEY (transaction_id) 
REFERENCES public.transactions(id) 
ON DELETE CASCADE;

-- Optional: Link Product for integrity
ALTER TABLE public.transaction_items DROP CONSTRAINT IF EXISTS fk_items_product;
ALTER TABLE public.transaction_items 
ADD CONSTRAINT fk_items_product
FOREIGN KEY (product_id) 
REFERENCES public.products(id) 
ON DELETE SET NULL; 

-- 4. TOPUP TRANSACTIONS Table
ALTER TABLE public.topup_transactions DROP CONSTRAINT IF EXISTS fk_topup_owner;
ALTER TABLE public.topup_transactions 
ADD CONSTRAINT fk_topup_owner
FOREIGN KEY (owner_id) 
REFERENCES public.users(id) 
ON DELETE CASCADE;

-- 5. PRODUCT RECIPES Table
ALTER TABLE public.product_recipes DROP CONSTRAINT IF EXISTS fk_recipe_product;
ALTER TABLE public.product_recipes 
ADD CONSTRAINT fk_recipe_product
FOREIGN KEY (product_id) 
REFERENCES public.products(id) 
ON DELETE CASCADE;

ALTER TABLE public.product_recipes DROP CONSTRAINT IF EXISTS fk_recipe_ingredient;
ALTER TABLE public.product_recipes 
ADD CONSTRAINT fk_recipe_ingredient
FOREIGN KEY (ingredient_id) 
REFERENCES public.products(id) 
ON DELETE CASCADE;

-- 6. CLEANUP & PERFORMANCE INDEXES
CREATE INDEX IF NOT EXISTS idx_products_owner ON public.products(owner_id);
CREATE INDEX IF NOT EXISTS idx_transactions_owner ON public.transactions(owner_id);
CREATE INDEX IF NOT EXISTS idx_items_transaction ON public.transaction_items(transaction_id);
