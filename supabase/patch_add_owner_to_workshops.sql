-- Add owner_id to workshops to link branches to an owner
alter table workshops 
add column if not exists owner_id uuid references users(id);

-- Optional: Index for performance
create index if not exists idx_workshops_owner_id on workshops(owner_id);

-- RLS Policy update (if RLS is enabled on workshops)
-- Allow owners to see their own workshops
-- (Assuming RLS might be enabled later or now)
-- create policy "Owners can view their workshops"
-- on workshops for select
-- using (owner_id = auth.uid()); -- Note: We use custom auth, so this might need adjustment if using Supabase Auth.
-- For now, since we use custom auth logic in Service, schema change is enough.

