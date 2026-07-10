ALTER TABLE public.stories
  ADD COLUMN IF NOT EXISTS language text NOT NULL DEFAULT 'english',
  ADD COLUMN IF NOT EXISTS discussion_questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS scene_urls jsonb NOT NULL DEFAULT '[]'::jsonb;