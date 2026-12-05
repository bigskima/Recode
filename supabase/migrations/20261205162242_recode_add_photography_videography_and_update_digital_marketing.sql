-- Keep existing participant skill references intact while updating the public label.
UPDATE public.recode_skill_options
SET name = 'Digital Marketing/Social Media Ads',
    category = 'Digital Skills',
    active = true
WHERE name = 'Social Media Ads';

-- Add the missing learning tracks to the database-driven registration options.
INSERT INTO public.recode_skill_options (name, category, sort_order, active)
VALUES
  ('Photography', 'Digital Skills', 6, true),
  ('Videography', 'Digital Skills', 7, true)
ON CONFLICT (name) DO UPDATE
SET category = EXCLUDED.category,
    sort_order = EXCLUDED.sort_order,
    active = true;
