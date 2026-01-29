-- ==============================================================================
-- RESET & SEED SCRIPT: FRESH START (DESTRUCTIVE!) - V3 (Permissions & Cache)
-- ==============================================================================
-- WARNING: THIS WILL DELETE ALL DATA IN: users, workshops, products, transactions, etc.
-- Use this to fix "Missing Table" or "PGRST205" errors.

BEGIN;

-- 0. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. DROP TABLES
DROP TABLE IF EXISTS public.users CASCADE;
DROP TABLE IF EXISTS public.workshops CASCADE;
DROP TABLE IF EXISTS public.products CASCADE;
DROP TABLE IF EXISTS public.transactions CASCADE;
DROP TABLE IF EXISTS public.matches CASCADE;
DROP TABLE IF EXISTS public.antrian CASCADE;
DROP TABLE IF EXISTS public.mechanics CASCADE;
DROP TABLE IF EXISTS public.customers CASCADE;
DROP TABLE IF EXISTS public.suppliers CASCADE;
DROP TABLE IF EXISTS public.mechanic_logs CASCADE;
DROP TABLE IF EXISTS public.stock_logs CASCADE;
DROP TABLE IF EXISTS public.settings CASCADE;

-- 2. CREATE TABLES
CREATE TABLE public.workshops (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    address TEXT,
    phone TEXT,
    footer_msg TEXT
);

CREATE TABLE public.users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    phone TEXT UNIQUE NOT NULL,
    name TEXT,
    pin TEXT,
    role TEXT DEFAULT 'owner',
    balance NUMERIC DEFAULT 0,
    workshop_id UUID REFERENCES public.workshops(id)
);

CREATE TABLE public.products (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    price NUMERIC DEFAULT 0,
    stock INTEGER DEFAULT 0,
    category TEXT,
    workshop_id UUID NOT NULL REFERENCES public.workshops(id)
);

CREATE TABLE public.transactions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    total_amount NUMERIC DEFAULT 0,
    status TEXT DEFAULT 'pending',
    payment_method TEXT,
    workshop_id UUID NOT NULL REFERENCES public.workshops(id),
    user_id UUID REFERENCES public.users(id)
);

-- 3. PERMISSIONS & SECURITY
-- Disable RLS (Custom Auth)
ALTER TABLE public.workshops DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.products DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions DISABLE ROW LEVEL SECURITY;

-- Explicit Grants (Fix for permission errors)
GRANT ALL ON TABLE public.workshops TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.users TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.products TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.transactions TO anon, authenticated, service_role;

-- 4. SEED DATA
-- Default Workshop
INSERT INTO public.workshops (id, name, slug, address, phone)
VALUES (
    '00000000-0000-0000-0000-000000000001', 
    'Bengkel Pusat', 
    'default-workshop', 
    'Jl. Demo No. 1', 
    '08123456789',
    'Menu: /menu/default-workshop'
);

-- Default User
INSERT INTO public.users (phone, name, pin, role, balance, workshop_id)
VALUES (
    '08123456789', 
    'Owner', 
    '123456', 
    'owner', 
    1000000, 
    '00000000-0000-0000-0000-000000000001'
);

-- Dummy Products
INSERT INTO public.products (name, price, stock, category, workshop_id)
VALUES 
    ('Oli MPX 1', 55000, 24, 'Oli', '00000000-0000-0000-0000-000000000001'),
    ('Kampas Rem Depan', 45000, 10, 'Sparepart', '00000000-0000-0000-0000-000000000001');

COMMIT;

-- 5. RELOAD SCHEMA CACHE (Force Supabase to see changes)
NOTIFY pgrst, 'reload schema';
