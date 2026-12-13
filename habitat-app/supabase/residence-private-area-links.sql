alter table public.private_spaces add column residence_area text;
alter table public.private_spaces add constraint private_spaces_residence_area_check check (residence_area in ('health-wellness','heirloom','bayou-blend','home-management','personal-routines'));
alter table public.private_spaces add constraint private_spaces_owner_residence_unique unique (owner_id,residence_area);