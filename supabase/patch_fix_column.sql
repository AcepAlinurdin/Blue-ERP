-- ==============================================================================
-- PATCH: FIX MISSING COLUMNS (Non-Destructive)
-- ==============================================================================
-- Run this if you see error: "column products.workshop_id does not exist"

BEGIN;

-- 1. Ensure 'workshops' table exists (if it was missing)
CREATE TABLE IF NOT EXISTS public.workshops (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    address TEXT,
    phone TEXT,
    footer_msg TEXT
);

-- 2. Ensure Default Workshop Exists
INSERT INTO public.workshops (id, name, slug)
VALUES ('00000000-0000-0000-0000-000000000001', 'Bengkel Pusat', 'default-workshop')
ON CONFLICT (id) DO NOTHING;

-- 3. Add 'workshop_id' to 'products' if missing
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'workshop_id') THEN
        ALTER TABLE public.products ADD COLUMN workshop_id UUID REFERENCES public.workshops(id);
    END IF;
END $$;

-- 4. Update existing products to have default workshop (fix NULLs)
UPDATE public.products 
SET workshop_id = '00000000-0000-0000-0000-000000000001' 
WHERE workshop_id IS NULL;

-- 5. Add 'workshop_id' to 'transactions' if missing
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'transactions' AND column_name = 'workshop_id') THEN
        ALTER TABLE public.transactions ADD COLUMN workshop_id UUID REFERENCES public.workshops(id);
    END IF;
END $$;

-- 6. Update existing transactions
UPDATE public.transactions 
SET workshop_id = '00000000-0000-0000-0000-000000000001' 
WHERE workshop_id IS NULL;

-- 7. Add 'workshop_id' to 'users' if missing (Fixes 400 Bad Request on Auth)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'workshop_id') THEN
        ALTER TABLE public.users ADD COLUMN workshop_id UUID REFERENCES public.workshops(id);
    END IF;
END $$;

-- 8. RELOAD CACHE
NOTIFY pgrst, 'reload schema';

COMMIT;
