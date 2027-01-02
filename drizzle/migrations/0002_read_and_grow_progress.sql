ALTER TABLE public.stories ADD COLUMN quiz jsonb NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE public.reading_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid NOT NULL DEFAULT auth.uid(),
  child_id uuid NOT NULL REFERENCES public.children(id) ON DELETE CASCADE,
  story_id uuid REFERENCES public.stories(id) ON DELETE SET NULL,
  questions_total integer NOT NULL DEFAULT 0,
  questions_correct integer NOT NULL DEFAULT 0,
  completed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (child_id, story_id)
);
CREATE INDEX reading_progress_parent_id_idx ON public.reading_progress (parent_id);
CREATE INDEX reading_progress_story_id_idx ON public.reading_progress (story_id);

GRANT SELECT, INSERT, UPDATE ON public.reading_progress TO authenticated;
GRANT ALL ON public.reading_progress TO service_role;
ALTER TABLE public.reading_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Parents can view their family's reading progress" ON public.reading_progress
  FOR SELECT TO authenticated USING (parent_id = (select auth.uid()));
CREATE POLICY "Parents can add reading progress for their children" ON public.reading_progress
  FOR INSERT TO authenticated WITH CHECK (
    parent_id = (select auth.uid())
    AND child_id IN (SELECT id FROM public.children WHERE parent_id = (select auth.uid()))
  );
CREATE POLICY "Parents can update their family's reading progress" ON public.reading_progress
  FOR UPDATE TO authenticated USING (parent_id = (select auth.uid())) WITH CHECK (parent_id = (select auth.uid()));

CREATE VIEW public.child_progress WITH (security_invoker = on) AS
  SELECT child_id,
         parent_id,
         count(*)::integer AS stories_read,
         coalesce(sum(questions_total), 0)::integer AS questions_answered,
         coalesce(sum(questions_correct), 0)::integer AS questions_correct
  FROM public.reading_progress
  GROUP BY child_id, parent_id;
GRANT SELECT ON public.child_progress TO authenticated;
GRANT SELECT ON public.child_progress TO service_role;