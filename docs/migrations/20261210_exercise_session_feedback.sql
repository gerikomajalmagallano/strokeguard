alter table public.exercise_sessions
  add column if not exists feedback text,
  add column if not exists notes text;

alter table public.exercise_sessions
  drop constraint if exists exercise_sessions_feedback_check;
alter table public.exercise_sessions
  add constraint exercise_sessions_feedback_check
  check (
    feedback is null
    or feedback in (
      'Comfortable',
      'A little difficult',
      'Very difficult',
      'Experienced discomfort',
      'Slightly difficult',
      'Difficult'
    )
  );

create or replace function public.save_exercise_session_feedback(
  p_exercise_session_id uuid,
  p_feedback text,
  p_notes text default null
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication is required to save exercise feedback.' using errcode = '42501';
  end if;

  if p_feedback is null or p_feedback not in (
    'Comfortable',
    'A little difficult',
    'Very difficult',
    'Experienced discomfort'
  ) then
    raise exception 'Choose one of the available exercise feedback options.' using errcode = '22023';
  end if;

  if length(coalesce(p_notes, '')) > 2000 then
    raise exception 'Exercise feedback comments must be 2000 characters or fewer.' using errcode = '22023';
  end if;

  update public.exercise_sessions s
  set feedback = p_feedback,
      notes = nullif(btrim(p_notes), '')
  where s.id = p_exercise_session_id
    and s.outcome_status = 'completed'
    and exists (
      select 1
      from public.patients p
      where p.id = s.patient_id
        and p.user_id = auth.uid()
    );

  if not found then
    raise exception 'Completed exercise session not found for the current user.' using errcode = '42501';
  end if;
end;
$$;

revoke all on function public.save_exercise_session_feedback(uuid, text, text) from public, anon, authenticated;
grant execute on function public.save_exercise_session_feedback(uuid, text, text) to authenticated;

notify pgrst, 'reload schema';
