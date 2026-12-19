-- Plätze im Raster mit vollem Namen anzeigen (Naturrasen/Kunstrasen statt NR/KR).
update public.fields set short_name = name;
