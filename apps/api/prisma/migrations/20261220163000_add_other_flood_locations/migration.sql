-- CreateTable: other_flood_locations (optional additional flooded road reported in Pathway 1 Q09)
CREATE TABLE "other_flood_locations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "flood_report_id" UUID NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "road_name" VARCHAR(160),
    "location" geography(Point, 4326) NOT NULL,

    CONSTRAINT "other_flood_locations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "other_flood_locations_flood_report_id_key" ON "other_flood_locations"("flood_report_id");
CREATE INDEX "other_flood_locations_location_gix" ON "other_flood_locations" USING GIST ("location");

ALTER TABLE "other_flood_locations"
    ADD CONSTRAINT "other_flood_locations_flood_report_id_fkey"
    FOREIGN KEY ("flood_report_id") REFERENCES "flood_reports"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
