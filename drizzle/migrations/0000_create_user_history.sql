CREATE TABLE public.lina_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  sender text NOT NULL CHECK (sender IN ('user', 'lina')),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 8000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX lina_messages_user_created_idx ON public.lina_messages (user_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.lina_messages TO authenticated;
GRANT ALL ON public.lina_messages TO service_role;
ALTER TABLE public.lina_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read their Lina messages" ON public.lina_messages FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Owners add their Lina messages" ON public.lina_messages FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Owners delete their Lina messages" ON public.lina_messages FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.portal_searches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 300),
  query text NOT NULL CHECK (char_length(query) BETWEEN 1 AND 600),
  answer text NOT NULL CHECK (char_length(answer) BETWEEN 1 AND 20000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX portal_searches_user_created_idx ON public.portal_searches (user_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.portal_searches TO authenticated;
GRANT ALL ON public.portal_searches TO service_role;
ALTER TABLE public.portal_searches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read their portal searches" ON public.portal_searches FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Owners add their portal searches" ON public.portal_searches FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Owners delete their portal searches" ON public.portal_searches FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.saved_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 255),
  mime_type text NOT NULL,
  size_bytes integer NOT NULL CHECK (size_bytes > 0),
  hash text NOT NULL CHECK (char_length(hash) = 64),
  storage_path text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, hash)
);
CREATE INDEX saved_documents_user_created_idx ON public.saved_documents (user_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.saved_documents TO authenticated;
GRANT ALL ON public.saved_documents TO service_role;
ALTER TABLE public.saved_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read their saved documents" ON public.saved_documents FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Owners add their saved documents" ON public.saved_documents FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Owners delete their saved documents" ON public.saved_documents FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

CREATE POLICY "Owners read their document files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'documentos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Owners upload their document files" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'documentos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Owners delete their document files" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'documentos' AND (storage.foldername(name))[1] = (select auth.uid())::text);