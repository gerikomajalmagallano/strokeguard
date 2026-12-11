begin;

-- Remove staff access and invite data, while retaining patient records and auth users.
-- Apply after the clinician-dashboard and caregiver-invite migrations.
drop trigger if exists register_caregiver_on_signup on auth.users;

do $$
begin
  if to_regclass('public.patients') is not null then
    execute 'drop trigger if exists prevent_assigned_staff_protected_field_changes on public.patients';
    execute 'drop policy if exists "Assigned staff can read linked patient profiles" on public.patients';
    execute 'drop policy if exists "Assigned staff can update linked patient profiles" on public.patients';
  end if;

  if to_regclass('public.assessments') is not null then
    execute 'drop policy if exists "Assigned staff can read linked patient assessments" on public.assessments';
  end if;

  if to_regclass('public.functional_assessments') is not null then
    execute 'drop policy if exists "Assigned staff can read linked functional assessments" on public.functional_assessments';
  end if;

  if to_regclass('public.exercise_sessions') is not null then
    execute 'drop policy if exists "Assigned staff can read linked exercise sessions" on public.exercise_sessions';
  end if;

  if to_regclass('public.staff_accounts') is not null then
    execute 'drop policy if exists "Staff can read their own role" on public.staff_accounts';
    execute 'drop policy if exists "Staff and linked patients can read staff profiles" on public.staff_accounts';
  end if;

  if to_regclass('public.staff_patient_access') is not null then
    execute 'drop policy if exists "Staff can read their own patient links" on public.staff_patient_access';
    execute 'drop policy if exists "Staff and patients can read their own patient links" on public.staff_patient_access';
    execute 'drop policy if exists "Staff and patients can revoke patient links" on public.staff_patient_access';
  end if;

  if to_regclass('storage.objects') is not null then
    execute 'drop policy if exists "Assigned staff can read linked patient profile photos" on storage.objects';
  end if;
end
$$;

drop function if exists public.prevent_assigned_staff_protected_field_changes();
drop function if exists public.staff_can_access_patient(uuid);
drop function if exists public.register_caregiver_on_signup();
drop function if exists public.create_caregiver_invite();
drop function if exists public.redeem_caregiver_invite(text);

drop table if exists public.caregiver_invites;
drop table if exists public.staff_patient_access;
drop table if exists public.staff_accounts;

do $$
begin
  if to_regclass('public.patients') is not null then
    execute 'drop policy if exists "Patients can read their own patient row" on public.patients';
    execute 'create policy "Patients can read their own patient row" on public.patients for select to authenticated using (user_id = auth.uid())';
    execute 'drop policy if exists "Patients can create their own patient row" on public.patients';
    execute 'create policy "Patients can create their own patient row" on public.patients for insert to authenticated with check (user_id = auth.uid())';
    execute 'drop policy if exists "Patients can update their own patient row" on public.patients';
    execute 'create policy "Patients can update their own patient row" on public.patients for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())';
    execute 'revoke update on public.patients from anon, authenticated';
    execute 'grant update (user_id, full_name, age, sex, date_of_birth, contact_number, address, date_of_stroke, stroke_type, affected_side, medical_conditions, current_medications, allergies, other_medical_information, profile_photo_path) on public.patients to authenticated';
  end if;
end
$$;

commit;
