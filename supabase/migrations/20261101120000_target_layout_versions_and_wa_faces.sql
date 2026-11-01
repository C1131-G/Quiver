-- Keep old vertical-triple marks identifiable while newer phones save
-- coordinates against the complete WA composite face.
alter table public.arrows
  add column target_layout_version smallint not null default 1,
  add constraint arrows_target_layout_version_check
    check (target_layout_version in (1, 2));

-- Give the WA options clear names without creating duplicate face choices.
update public.target_faces
set name = 'WA Full (122 cm)'
where name = '122 cm';

update public.target_faces
set name = 'WA 6 ring (80 cm)'
where name = '80 cm 6-ring';

update public.target_faces
set name = 'WA 5 Ring'
where name = 'WA 5 ring';

insert into public.target_faces (name, diameter_cm, lowest_score, sort_order)
values
  ('WA 5 Ring', 40, 6, 7),
  ('WA vertical 3 spot', 40, 6, 8)
on conflict (name) do update
set diameter_cm = excluded.diameter_cm,
    lowest_score = excluded.lowest_score,
    sort_order = excluded.sort_order;
