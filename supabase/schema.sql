-- VISO: شغّل هذا الملف كاملًا في Supabase > SQL Editor
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade, -- شركة واحدة لكل مستخدم
  name text not null default '',
  tax_number text, commercial_register text, address text, email text, phone text,
  currency text not null default 'SAR',
  financial_year_start_month int not null default 1 check (financial_year_start_month between 1 and 12),
  created_at timestamptz not null default now()
);
create table if not exists public.excel_imports (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  file_name text, period_year int not null, period_month int not null check (period_month between 1 and 12),
  total_records int default 0, imported_records int default 0, failed_records int default 0,
  created_at timestamptz not null default now(),
  unique (company_id, period_year, period_month)  -- يمنع تكرار الشهر نفسه
);
create table if not exists public.financial_records (
  id bigint generated always as identity primary key,
  company_id uuid not null references public.companies(id) on delete cascade,
  import_id uuid not null references public.excel_imports(id) on delete cascade,
  period_year int not null, period_month int not null,
  account_code text, account_name text,
  debit numeric(18,2) not null default 0, credit numeric(18,2) not null default 0, balance numeric(18,2) not null default 0,
  notes text, transaction_date date
);
create index if not exists fr_company_period on public.financial_records (company_id, period_year, period_month);
create index if not exists fr_import on public.financial_records (import_id);

alter table public.companies enable row level security;
alter table public.excel_imports enable row level security;
alter table public.financial_records enable row level security;

drop policy if exists "own company" on public.companies;
create policy "own company" on public.companies for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "own imports" on public.excel_imports;
create policy "own imports" on public.excel_imports for all
  using (exists (select 1 from public.companies c where c.id = company_id and c.user_id = auth.uid()))
  with check (exists (select 1 from public.companies c where c.id = company_id and c.user_id = auth.uid()));
drop policy if exists "own records" on public.financial_records;
create policy "own records" on public.financial_records for all
  using (exists (select 1 from public.companies c where c.id = company_id and c.user_id = auth.uid()))
  with check (exists (select 1 from public.companies c where c.id = company_id and c.user_id = auth.uid()));
