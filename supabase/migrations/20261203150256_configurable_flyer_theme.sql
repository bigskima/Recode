ALTER TABLE public.recode_events ADD COLUMN IF NOT EXISTS flyer_theme text NOT NULL DEFAULT 'dark-editorial' CHECK (flyer_theme IN ('dark-editorial','warm-paper','bold-contrast'));
