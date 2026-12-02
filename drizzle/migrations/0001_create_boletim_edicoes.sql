CREATE TABLE public.boletim_edicoes (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  synced_at timestamptz NOT NULL DEFAULT now(),
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  feeds_ok integer NOT NULL DEFAULT 0,
  feeds_total integer NOT NULL DEFAULT 0
);

GRANT SELECT ON public.boletim_edicoes TO anon, authenticated;
GRANT ALL ON public.boletim_edicoes TO service_role;

ALTER TABLE public.boletim_edicoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read the news bulletin"
ON public.boletim_edicoes FOR SELECT TO anon, authenticated
USING (true);