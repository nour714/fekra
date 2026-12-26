-- Fekra 0004: Add New Year's Eve category & template (new-year-spark)

alter table public.templates drop constraint if exists templates_category_check;
alter table public.templates
  add constraint templates_category_check
  check (category in ('newyear', 'couples', 'birthday', 'friends', 'parents', 'graduation', 'apology', 'baby'));

insert into public.templates (id, slug, category, name_ar, theme_tokens, default_sections, is_active, sort_order)
values
  ('new-year-spark', 'new-year-spark', 'newyear', 'ليلة العام الجديد', '{}'::jsonb, '{}'::jsonb, true, 0)
on conflict (id) do update set
  slug = excluded.slug,
  category = excluded.category,
  name_ar = excluded.name_ar,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order;
