-- Preserve exact passwords, including intentional leading/trailing spaces.
-- Only the blank-input check trims; the value passed to crypt() remains unchanged.
DO $$
DECLARE
  v_definition text;
BEGIN
  SELECT pg_get_functiondef('public.verify_portal_login(text,text,text)'::regprocedure)
  INTO v_definition;

  IF position('v_pwd text := trim(COALESCE(p_password, ''''));' in v_definition) = 0 THEN
    RAISE EXCEPTION 'Expected password normalization was not found; refusing to alter authentication function';
  END IF;

  v_definition := replace(
    v_definition,
    'v_pwd text := trim(COALESCE(p_password, ''''));',
    'v_pwd text := COALESCE(p_password, '''');'
  );
  v_definition := replace(
    v_definition,
    'IF v_clean = '''' OR v_pwd = '''' THEN',
    'IF v_clean = '''' OR trim(v_pwd) = '''' THEN'
  );

  EXECUTE v_definition;
END;
$$;
