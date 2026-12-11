alter table public.patients
  add column if not exists date_of_birth date,
  add column if not exists contact_number text,
  add column if not exists address text,
  add column if not exists date_of_stroke date,
  add column if not exists stroke_type text,
  add column if not exists affected_side text,
  add column if not exists medical_conditions text,
  add column if not exists current_medications text,
  add column if not exists allergies text,
  add column if not exists other_medical_information text,
  add column if not exists profile_photo_path text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.patients'::regclass
      and conname = 'patients_stroke_type_check'
  ) then
    alter table public.patients
      add constraint patients_stroke_type_check
      check (stroke_type is null or stroke_type in ('Ischemic', 'Hemorrhagic', 'Unknown'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.patients'::regclass
      and conname = 'patients_affected_side_check'
  ) then
    alter table public.patients
      add constraint patients_affected_side_check
      check (affected_side is null or affected_side in ('Left', 'Right', 'Both', 'Unknown'));
  end if;
end
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'patient-profile-photos',
  'patient-profile-photos',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']::text[]
)
on conflict (id) do update
set name = excluded.name,
    public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Patients can read their own profile photos" on storage.objects;
create policy "Patients can read their own profile photos" on storage.objects
  for select to authenticated using (
    bucket_id = 'patient-profile-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Patients can upload their own profile photos" on storage.objects;
create policy "Patients can upload their own profile photos" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'patient-profile-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Patients can update their own profile photos" on storage.objects;
create policy "Patients can update their own profile photos" on storage.objects
  for update to authenticated using (
    bucket_id = 'patient-profile-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  ) with check (
    bucket_id = 'patient-profile-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Patients can delete their own profile photos" on storage.objects;
create policy "Patients can delete their own profile photos" on storage.objects
  for delete to authenticated using (
    bucket_id = 'patient-profile-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

notify pgrst, 'reload schema';
