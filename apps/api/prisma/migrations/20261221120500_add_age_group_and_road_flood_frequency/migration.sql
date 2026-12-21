ALTER TABLE "flood_reports"
ADD COLUMN IF NOT EXISTS "age_group" VARCHAR(32);

ALTER TABLE "flood_locations"
ADD COLUMN IF NOT EXISTS "flood_frequency" VARCHAR(32);

ALTER TABLE "other_flood_locations"
ADD COLUMN IF NOT EXISTS "flood_frequency" VARCHAR(32);
