alter table public.exercises
  add column if not exists demonstration_image_url text,
  add column if not exists demonstration_video_url text;

alter table public.exercise_sessions
  add column if not exists outcome_status text not null default 'completed',
  add column if not exists recorded_at timestamptz,
  add column if not exists recommendation_session_id uuid;

update public.exercise_sessions
set recorded_at = completed_at
where recorded_at is null;

alter table public.exercise_sessions
  alter column completed_at drop not null,
  alter column recorded_at set default now(),
  alter column recorded_at set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.exercise_sessions'::regclass
      and conname = 'exercise_sessions_outcome_status_check'
  ) then
    alter table public.exercise_sessions
      add constraint exercise_sessions_outcome_status_check
      check (outcome_status in ('completed', 'skipped'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.exercise_sessions'::regclass
      and conname = 'exercise_sessions_outcome_completion_check'
  ) then
    alter table public.exercise_sessions
      add constraint exercise_sessions_outcome_completion_check
      check (
        (outcome_status = 'completed' and completed_at is not null)
        or (outcome_status = 'skipped' and completed_at is null)
      );
  end if;
end
$$;

create unique index if not exists exercise_sessions_recommendation_session_exercise_idx
  on public.exercise_sessions (recommendation_session_id, exercise_id)
  where recommendation_session_id is not null;

create or replace function public.save_recommendation_exercise_outcome(
  p_patient_id uuid,
  p_assessment_id uuid,
  p_exercise_id integer,
  p_outcome_status text
)
returns uuid
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_exercise_name text;
  v_eligibility_status text;
  v_session_id uuid;
  v_existing_status text;
begin
  if auth.uid() is null then
    raise exception 'Authentication is required to record an exercise outcome.' using errcode = '42501';
  end if;

  if p_outcome_status is null or p_outcome_status not in ('completed', 'skipped') then
    raise exception 'Exercise outcome must be completed or skipped.' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.patients p
    where p.id = p_patient_id and p.user_id = auth.uid()
  ) then
    raise exception 'You can only record exercise outcomes for your own patient profile.' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.assessments a
    where a.id = p_assessment_id and a.patient_id = p_patient_id
  ) then
    raise exception 'The assessment does not belong to this patient profile.' using errcode = '42501';
  end if;

  select e.name, e.eligibility_status
  into v_exercise_name, v_eligibility_status
  from public.exercises e
  where e.id = p_exercise_id;

  if not found or v_eligibility_status <> 'eligible' then
    raise exception 'This exercise is not marked eligible in the catalogue.' using errcode = '22023';
  end if;

  select s.id, s.outcome_status
  into v_session_id, v_existing_status
  from public.exercise_sessions s
  where s.patient_id = p_patient_id
    and s.assessment_id = p_assessment_id
    and s.exercise_id = p_exercise_id
  order by s.recorded_at desc
  limit 1;

  if found then
    if v_existing_status <> p_outcome_status then
      raise exception 'This exercise already has a different recorded outcome for this assessment.' using errcode = '23505';
    end if;
    return v_session_id;
  end if;

  insert into public.exercise_sessions (
    patient_id,
    assessment_id,
    exercise_id,
    exercise_name,
    completed_at,
    recorded_at,
    outcome_status,
    recommendation_session_id
  ) values (
    p_patient_id,
    p_assessment_id,
    p_exercise_id,
    v_exercise_name,
    case when p_outcome_status = 'completed' then now() else null end,
    now(),
    p_outcome_status,
    p_assessment_id
  )
  on conflict (recommendation_session_id, exercise_id)
    where recommendation_session_id is not null
    do nothing
  returning id into v_session_id;

  if v_session_id is null then
    select s.id, s.outcome_status
    into v_session_id, v_existing_status
    from public.exercise_sessions s
    where s.recommendation_session_id = p_assessment_id
      and s.exercise_id = p_exercise_id;

    if not found then
      raise exception 'The exercise outcome could not be saved.' using errcode = 'P0001';
    end if;
    if v_existing_status <> p_outcome_status then
      raise exception 'This exercise already has a different recorded outcome for this assessment.' using errcode = '23505';
    end if;
  end if;

  return v_session_id;
end;
$$;

revoke all on function public.save_recommendation_exercise_outcome(uuid, uuid, integer, text) from public, anon;
grant execute on function public.save_recommendation_exercise_outcome(uuid, uuid, integer, text) to authenticated;

notify pgrst, 'reload schema';
