-- Stammdaten Feldeinteilung: Anlagen Mortin und Moos mit ihren 6 buchbaren Plätzen.
-- Mortin: Nord + Süd bilden jeweils zusammen ein ganzes Feld; Moos: je ein ganzes Feld.
insert into public.venues (id, name, sort_order) values
  ('50000000-0000-0000-0000-000000000001', 'Mortin', 10),
  ('50000000-0000-0000-0000-000000000002', 'Moos', 20)
on conflict do nothing;
insert into public.fields (id, venue_id, name, short_name, full_field_key, sort_order) values
  ('51000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001', 'Naturrasen Nord', 'NR Nord', 'mortin-rasen', 10),
  ('51000000-0000-0000-0000-000000000002', '50000000-0000-0000-0000-000000000001', 'Naturrasen Süd', 'NR Süd', 'mortin-rasen', 20),
  ('51000000-0000-0000-0000-000000000003', '50000000-0000-0000-0000-000000000001', 'Kunstrasen Nord', 'KR Nord', 'mortin-kr', 30),
  ('51000000-0000-0000-0000-000000000004', '50000000-0000-0000-0000-000000000001', 'Kunstrasen Süd', 'KR Süd', 'mortin-kr', 40),
  ('51000000-0000-0000-0000-000000000005', '50000000-0000-0000-0000-000000000002', 'Naturrasen', 'Naturrasen', null, 50),
  ('51000000-0000-0000-0000-000000000006', '50000000-0000-0000-0000-000000000002', 'Kunstrasen', 'Kunstrasen', null, 60)
on conflict do nothing;
