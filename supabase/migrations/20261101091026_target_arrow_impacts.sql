-- Keep target marks with the arrow so QuiverScore can redraw them after a
-- restart or a history pull. Coordinates are normalized to the target image.
alter table public.arrows
  add column target_x real,
  add column target_y real,
  add column arrow_diameter_mm numeric(4, 1),
  add constraint arrows_target_mark_complete check (
    (target_x is null and target_y is null and arrow_diameter_mm is null)
    or (
      target_x is not null
      and target_y is not null
      and arrow_diameter_mm is not null
      and target_x between 0 and 1
      and target_y between 0 and 1
      and arrow_diameter_mm between 2 and 15
    )
  );
