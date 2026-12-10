-- Costa Viva 2.0: base pública de incidencias ciudadanas.
-- Ejecuta una vez en el SQL Editor del proyecto Supabase builder_day.
-- Solo se publica información ciudadana; no se almacenan nombres, correos ni teléfonos.

create table if not exists public.coastal_reports (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 4 and 90),
  description text not null check (char_length(description) between 8 and 500),
  category text not null check (category in ('Oleaje', 'Inundación', 'Infraestructura', 'Ambiente', 'Otro')),
  community text not null check (community in ('San Jacinto', 'San Alejo', 'San Clemente')),
  status text not null default 'pending' check (status in ('pending', 'review', 'resolved')),
  priority text not null default 'normal' check (priority in ('normal', 'elevated', 'urgent')),
  location_label text,
  photo_url text,
  source text not null default 'citizen' check (source = 'citizen'),
  created_at timestamptz not null default now()
);

alter table public.coastal_reports enable row level security;
grant select, insert on public.coastal_reports to anon, authenticated;

drop policy if exists "Anyone can read coastal reports" on public.coastal_reports;
create policy "Anyone can read coastal reports"
  on public.coastal_reports for select to anon, authenticated using (true);

drop policy if exists "Anyone can submit a coastal report" on public.coastal_reports;
create policy "Anyone can submit a coastal report"
  on public.coastal_reports for insert to anon, authenticated with check (
    status = 'pending' and source = 'citizen'
  );


