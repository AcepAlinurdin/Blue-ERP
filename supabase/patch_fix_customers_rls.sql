-- FIX RLS: App uses Custom Auth (not Supabase Auth), so we must allow public access
-- Drop previous restrictive policies
drop policy if exists "Enable read access for authenticated users" on customers;
drop policy if exists "Enable insert for authenticated users" on customers;
drop policy if exists "Enable update for authenticated users" on customers;
drop policy if exists "Enable delete for authenticated users" on customers;

-- Option 1: Disable RLS completely (Easiest for this architecture)
alter table customers disable row level security;

-- Option 2: OR Keep RLS but allow public (if you prefer enabled)
-- create policy "Allow public access" on customers for all using (true) with check (true);
