drop policy if exists "Patients can delete their own assessments" on public.assessments;
create policy "Patients can delete their own assessments" on public.assessments
  for delete to authenticated using (
    exists (
      select 1
      from public.patients p
      where p.id = assessments.patient_id
        and p.user_id = auth.uid()
    )
  );

drop policy if exists "Patients can delete linked exercise sessions for their assessments" on public.exercise_sessions;
create policy "Patients can delete linked exercise sessions for their assessments" on public.exercise_sessions
  for delete to authenticated using (
    assessment_id is not null
    and exists (
      select 1
      from public.assessments a
      join public.patients p on p.id = a.patient_id
      where a.id = exercise_sessions.assessment_id
        and a.patient_id = exercise_sessions.patient_id
        and p.user_id = auth.uid()
    )
  );

grant delete on public.assessments, public.exercise_sessions to authenticated;

create or replace function public.delete_assessment_history(p_assessment_id uuid)
returns void
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication is required to delete assessment history.' using errcode = '42501';
  end if;

  delete from public.exercise_sessions s
  using public.assessments a, public.patients p
  where s.assessment_id = p_assessment_id
    and a.id = s.assessment_id
    and a.patient_id = s.patient_id
    and p.id = a.patient_id
    and p.user_id = auth.uid();

  delete from public.assessments a
  using public.patients p
  where a.id = p_assessment_id
    and p.id = a.patient_id
    and p.user_id = auth.uid();

  if not found then
    raise exception 'Assessment history record not found for the current user.' using errcode = '42501';
  end if;
end;
$$;

revoke all on function public.delete_assessment_history(uuid) from public, anon, authenticated;
grant execute on function public.delete_assessment_history(uuid) to authenticated;

notify pgrst, 'reload schema';
