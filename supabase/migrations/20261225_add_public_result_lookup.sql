-- Public Result Lookup & Published Exam Catalog RPCs:
-- 1) get_published_exam_catalog(): returns active exams created in Admin Results (no student PII)
-- 2) lookup_public_student_result(p_identifier, p_dob): verifies Student ID / Application No + DOB
--    and returns that student's uploaded exam results across all exams (Half Yearly, Annual, Tests).

create or replace function public.get_published_exam_catalog()
returns table (
  id uuid,
  exam_name text,
  exam_date date,
  session text,
  subject_count bigint,
  published_count bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    e.id,
    e.exam_name,
    e.exam_date,
    e.session,
    (select count(*) from public.exam_subjects es where es.exam_id = e.id) as subject_count,
    (select count(*) from public.student_exams se where se.master_exam_id = e.id) as published_count
  from public.exams e
  where e.active = true
  order by e.exam_date desc nulls last, e.created_at desc;
$$;

grant execute on function public.get_published_exam_catalog() to anon, authenticated;

create or replace function public.lookup_public_student_result(
  p_identifier text,
  p_dob date
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_id text := upper(trim(coalesce(p_identifier, '')));
  v_student record;
  v_exams jsonb;
begin
  if v_id = '' or p_dob is null then
    return jsonb_build_object('found', false, 'reason', 'Student ID / Application Number and Date of Birth are required.');
  end if;

  select
    a.id,
    a.student_id,
    a.application_number,
    a.student_name,
    a.father_name,
    a.guardian_name,
    a.course,
    a.date_of_birth,
    a.admission_year
  into v_student
  from public.admissions a
  where a.status = 'approved'
    and a.date_of_birth = p_dob
    and (
      upper(trim(coalesce(a.student_id, ''))) = v_id
      or upper(trim(coalesce(a.application_number, ''))) = v_id
    )
  order by a.created_at desc
  limit 1;

  if not found then
    return jsonb_build_object(
      'found', false,
      'reason', 'No approved student record matched that Student ID / Application Number and Date of Birth.'
    );
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', e.id,
        'master_exam_id', e.master_exam_id,
        'exam_type', e.exam_type,
        'exam_name', e.exam_name,
        'exam_date', e.exam_date,
        'session', e.session,
        'remarks', e.remarks,
        'result_status', e.result_status,
        'marks', coalesce(
          (
            select jsonb_agg(
              jsonb_build_object(
                'subject', m.subject,
                'max_marks', m.max_marks,
                'obtained_marks', m.obtained_marks,
                'grade', m.grade,
                'result_status', m.result_status,
                'attendance_status', m.attendance_status,
                'remarks', m.remarks
              )
              order by m.subject asc
            )
            from public.student_exam_marks m
            where m.exam_id = e.id
          ),
          '[]'::jsonb
        )
      )
      order by e.exam_date desc nulls last, e.created_at desc
    ),
    '[]'::jsonb
  )
  into v_exams
  from public.student_exams e
  where e.admission_id = v_student.id;

  return jsonb_build_object(
    'found', true,
    'student', jsonb_build_object(
      'student_id', v_student.student_id,
      'application_number', v_student.application_number,
      'student_name', v_student.student_name,
      'father_name', v_student.father_name,
      'guardian_name', v_student.guardian_name,
      'course', v_student.course,
      'date_of_birth', v_student.date_of_birth,
      'admission_year', v_student.admission_year
    ),
    'exams', v_exams
  );
end;
$$;

grant execute on function public.lookup_public_student_result(text, date) to anon, authenticated;
