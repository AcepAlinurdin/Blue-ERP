-- ==============================================================================
-- MIGRATION SCRIPT: Single-Tenant to Multi-Tenant (Workshop-Based) - WITH SEED DATA
-- ==============================================================================
-- NOTE: This app uses Custom PIN Auth (not Supabase Auth). 
-- Therefore we MUST NOT enable RLS, otherwise the app cannot read data.
-- Security is handled at the Application Level (TenantGuard + Service Filters).

BEGIN;

-- 1. Create 'workshops' Table
CREATE TABLE IF NOT EXISTS public.workshops (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    address TEXT,
    phone TEXT,
    footer_msg TEXT
);

-- 2. Migrate Data from 'settings' to 'workshops'
DO $$
DECLARE
    default_workshop_id UUID;
    settings_exist BOOLEAN;
BEGIN
    SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'settings') INTO settings_exist;

    IF settings_exist THEN
        INSERT INTO public.workshops (name, slug, address, phone, footer_msg)
        SELECT COALESCE(shop_name, 'My Workshop'), 'default-workshop', address, phone, footer_msg
        FROM public.settings LIMIT 1
        ON CONFLICT (slug) DO NOTHING;
    ELSE
        INSERT INTO public.workshops (name, slug)
        VALUES ('My Workshop', 'default-workshop')
        ON CONFLICT (slug) DO NOTHING;
    END IF;

    -- Store the Default Workshop ID for migration
    SELECT id INTO default_workshop_id FROM public.workshops WHERE slug = 'default-workshop' LIMIT 1;

    -- ==========================================================================
    -- 3. ENSURE USER TABLES EXIST (Sync DB with Codebase)
    -- ==========================================================================
    
    CREATE TABLE IF NOT EXISTS public.users (
        id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
        phone TEXT UNIQUE NOT NULL,
        name TEXT,
        pin TEXT,
        role TEXT DEFAULT 'owner',
        balance NUMERIC DEFAULT 0
    );

    -- ==========================================================================
    -- 4. Add 'workshop_id' to all tables and link to Default Workshop
    -- ==========================================================================

    -- Table: users
    ALTER TABLE public.users ADD COLUMN IF NOT EXISTS workshop_id UUID REFERENCES public.workshops(id);
    UPDATE public.users SET workshop_id = default_workshop_id WHERE workshop_id IS NULL;

    -- Table: products (Inventory)
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'products') THEN
        ALTER TABLE public.products ADD COLUMN IF NOT EXISTS workshop_id UUID REFERENCES public.workshops(id);
        UPDATE public.products SET workshop_id = default_workshop_id WHERE workshop_id IS NULL;
        ALTER TABLE public.products ALTER COLUMN workshop_id SET NOT NULL;
    END IF;

    -- Table: transactions
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'transactions') THEN
        ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS workshop_id UUID REFERENCES public.workshops(id);
        UPDATE public.transactions SET workshop_id = default_workshop_id WHERE workshop_id IS NULL;
        ALTER TABLE public.transactions ALTER COLUMN workshop_id SET NOT NULL;
    END IF;

    -- Other Tables (Repeat pattern)
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'antrian') THEN
        ALTER TABLE public.antrian ADD COLUMN IF NOT EXISTS workshop_id UUID REFERENCES public.workshops(id);
        UPDATE public.antrian SET workshop_id = default_workshop_id WHERE workshop_id IS NULL;
    END IF;

    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'mechanics') THEN
        ALTER TABLE public.mechanics ADD COLUMN IF NOT EXISTS workshop_id UUID REFERENCES public.workshops(id);
        UPDATE public.mechanics SET workshop_id = default_workshop_id WHERE workshop_id IS NULL;
    END IF;

    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'customers') THEN
        ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS workshop_id UUID REFERENCES public.workshops(id);
        UPDATE public.customers SET workshop_id = default_workshop_id WHERE workshop_id IS NULL;
    END IF;
    
    -- ==========================================================================
    -- 5. DISABLE RLS (Critical for Custom Auth)
    -- ==========================================================================
    
    ALTER TABLE public.workshops DISABLE ROW LEVEL SECURITY;
    ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;
    
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'products') THEN
        ALTER TABLE public.products DISABLE ROW LEVEL SECURITY;
    END IF;
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'transactions') THEN
        ALTER TABLE public.transactions DISABLE ROW LEVEL SECURITY;
    END IF;

    -- ==========================================================================
    -- 6. SEED DATA (DEFAULT USER)
    -- ==========================================================================
    
    -- Insert Default Owner if not exists
    INSERT INTO public.users (phone, name, pin, role, balance, workshop_id)
    VALUES ('08123456789', 'Owner', '123456', 'owner', 1000000, default_workshop_id)
    ON CONFLICT (phone) DO UPDATE 
    SET workshop_id = default_workshop_id,
        balance = 1000000; -- Reset balance for testing

END $$;

COMMIT;
