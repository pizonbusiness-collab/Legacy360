DROP POLICY IF EXISTS "Anyone can read the news bulletin" ON public.boletim_edicoes;
REVOKE ALL ON public.boletim_edicoes FROM anon, authenticated;