-- SPL LEADX Legal & Compliance Schema

CREATE TABLE IF NOT EXISTS public.legal_policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  policy_slug text UNIQUE NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  content jsonb NOT NULL DEFAULT '[]'::jsonb,
  version text NOT NULL DEFAULT '1.0.0',
  effective_date date NOT NULL DEFAULT CURRENT_DATE,
  last_updated date NOT NULL DEFAULT CURRENT_DATE,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_policy_acceptances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  policy_id uuid REFERENCES public.legal_policies(id) ON DELETE SET NULL,
  policy_slug text NOT NULL,
  policy_version text NOT NULL,
  acceptance_type text NOT NULL CHECK (acceptance_type IN ('terms', 'privacy', 'policy_ack')),
  accepted_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_legal_policies_slug_published
  ON public.legal_policies (policy_slug, is_published);

CREATE INDEX IF NOT EXISTS idx_user_policy_acceptances_user
  ON public.user_policy_acceptances (user_id, accepted_at DESC);

ALTER TABLE public.legal_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_policy_acceptances ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read published legal policies" ON public.legal_policies;
CREATE POLICY "Public can read published legal policies"
  ON public.legal_policies
  FOR SELECT
  USING (is_published = true);

DROP POLICY IF EXISTS "Admins manage all legal policies" ON public.legal_policies;
CREATE POLICY "Admins manage all legal policies"
  ON public.legal_policies
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.id = auth.uid() AND ur.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.id = auth.uid() AND ur.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Users read own policy acceptances" ON public.user_policy_acceptances;
CREATE POLICY "Users read own policy acceptances"
  ON public.user_policy_acceptances
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own policy acceptances" ON public.user_policy_acceptances;
CREATE POLICY "Users insert own policy acceptances"
  ON public.user_policy_acceptances
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins read all policy acceptances" ON public.user_policy_acceptances;
CREATE POLICY "Admins read all policy acceptances"
  ON public.user_policy_acceptances
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.id = auth.uid() AND ur.role = 'admin'
    )
  );
