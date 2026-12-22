-- Custom portal authentication: staff and administrators sign in by account ID.
-- Existing account IDs are the teachers collection document IDs; student IDs remain unchanged.
-- This intentionally leaves school records, credential hashes, sessions, and RLS policies intact.
DO $migration$
DECLARE
  v_def text;
  v_staff_marker text := 'IF lower(COALESCE(p_role, '''')) = ''staff'' THEN';
  v_not_found_marker text := '    IF v_doc_id IS NULL THEN
      RETURN jsonb_build_object(''ok'', false, ''reason'', ''not_found'');
    END IF;';
  v_start integer;
  v_end integer;
  v_replacement text := '
    -- Staff/Admin sign in strictly with their account ID (teachers.doc_id).
    -- No username, class-name, or previous-username aliases are accepted.
    SELECT r.doc_id, r.data INTO v_doc_id, v_account
    FROM public.school_portal_records r
    WHERE r.collection = ''teachers''
      AND lower(r.doc_id) = lower(v_clean)
    LIMIT 1;

';
BEGIN
  v_def := pg_get_functiondef('public.verify_portal_login(text,text,text)'::regprocedure);
  v_start := position(v_staff_marker in v_def) + length(v_staff_marker);
  v_end := position(v_not_found_marker in v_def);

  IF v_start <= length(v_staff_marker) OR v_end <= v_start THEN
    RAISE EXCEPTION 'Could not safely locate staff ID lookup block; no changes made.';
  END IF;

  v_def := substring(v_def from 1 for v_start)
           || v_replacement
           || substring(v_def from v_end);
  EXECUTE v_def;
END
$migration$;
