-- Membuat tabel customers
create table if not exists customers (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  phone text,
  email text,
  address text,
  branch_id uuid references workshops(id), -- Relasi ke Workshop/Cabang
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table customers enable row level security;

-- Policy: Allow all authenticated users to read/write for now (can be refined later)
create policy "Enable read access for authenticated users"
on customers for select
using (auth.role() = 'authenticated');

create policy "Enable insert for authenticated users"
on customers for insert
with check (auth.role() = 'authenticated');

create policy "Enable update for authenticated users"
on customers for update
using (auth.role() = 'authenticated');

create policy "Enable delete for authenticated users"
on customers for delete
using (auth.role() = 'authenticated');
