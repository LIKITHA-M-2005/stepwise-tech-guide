CREATE TABLE public.login_accounts (
  username text PRIMARY KEY CHECK (username IN ('admin', 'student')),
  user_id uuid NOT NULL UNIQUE,
  email text NOT NULL UNIQUE,
  password_version text NOT NULL
);
GRANT ALL ON public.login_accounts TO service_role;
ALTER TABLE public.login_accounts ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.login_accounts IS 'Demo usernames from the workshop guide. Server only: RLS has no policies on purpose. Passwords are hashed by the auth system.';