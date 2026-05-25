-- Run this entire file in your Supabase SQL editor (supabase.com → your project → SQL editor)

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Brands
create table brands (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  complexity text not null default 'med' check (complexity in ('low', 'med', 'high')),
  created_at timestamptz default now()
);

-- Tasks
create table tasks (
  id uuid primary key default uuid_generate_v4(),
  brand_id uuid references brands(id) on delete cascade,
  text text not null,
  priority text not null default 'med' check (priority in ('high', 'med', 'low')),
  done boolean not null default false,
  created_at timestamptz default now()
);

-- Issues
create table issues (
  id uuid primary key default uuid_generate_v4(),
  brand_id uuid references brands(id) on delete cascade,
  title text not null,
  severity text not null default 'medium' check (severity in ('critical', 'high', 'medium', 'low')),
  notes text,
  resolved boolean not null default false,
  created_at timestamptz default now()
);

-- Sales data (one row per brand per month)
create table sales_data (
  id uuid primary key default uuid_generate_v4(),
  brand_id uuid references brands(id) on delete cascade,
  month text not null,  -- format: YYYY-MM
  revenue numeric not null default 0,
  created_at timestamptz default now(),
  unique(brand_id, month)
);

-- Ad data (one row per brand per month)
create table ad_data (
  id uuid primary key default uuid_generate_v4(),
  brand_id uuid references brands(id) on delete cascade,
  month text not null,  -- format: YYYY-MM
  budget numeric,
  roas numeric,
  created_at timestamptz default now(),
  unique(brand_id, month)
);

-- Roadmap items
create table roadmap_items (
  id uuid primary key default uuid_generate_v4(),
  brand_id uuid references brands(id) on delete cascade,
  text text not null,
  due_date date,
  done boolean not null default false,
  created_at timestamptz default now()
);

-- Row Level Security: all authenticated users can read/write everything
-- (for a single-team setup — adjust if you need per-user access control)
alter table brands enable row level security;
alter table tasks enable row level security;
alter table issues enable row level security;
alter table sales_data enable row level security;
alter table ad_data enable row level security;
alter table roadmap_items enable row level security;

create policy "authenticated users full access" on brands for all using (auth.role() = 'authenticated');
create policy "authenticated users full access" on tasks for all using (auth.role() = 'authenticated');
create policy "authenticated users full access" on issues for all using (auth.role() = 'authenticated');
create policy "authenticated users full access" on sales_data for all using (auth.role() = 'authenticated');
create policy "authenticated users full access" on ad_data for all using (auth.role() = 'authenticated');
create policy "authenticated users full access" on roadmap_items for all using (auth.role() = 'authenticated');
