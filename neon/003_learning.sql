-- Learning tools: a target tempo per song, and one-minute chord change drills.

-- The tempo you are aiming for (BPM). The metronome opens below it and climbs.
alter table public.songs
  add column if not exists target_bpm smallint check (target_bpm between 30 and 260);

-- One-minute changes: how many clean switches between two chords in a minute.
create table if not exists public.change_drills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default public.app_user_id(),
  song_id uuid references public.songs on delete set null,
  from_chord text not null check (char_length(from_chord) between 1 and 12),
  to_chord text not null check (char_length(to_chord) between 1 and 12),
  changes smallint not null check (changes between 0 and 300),
  date date not null default current_date,
  created_at timestamptz not null default now()
);

create index if not exists change_drills_user_pair_idx
  on public.change_drills (user_id, from_chord, to_chord, created_at desc);

alter table public.change_drills enable row level security;

drop policy if exists "own change drills" on public.change_drills;
create policy "own change drills" on public.change_drills for all to authenticated
  using (user_id = (select public.app_user_id()) and (select public.is_member()))
  with check (user_id = (select public.app_user_id()) and (select public.is_member()));

grant select, insert, update, delete on public.change_drills to authenticated;
