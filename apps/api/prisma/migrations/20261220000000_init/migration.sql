-- Enable required extensions for UUID generation and PostGIS spatial storage
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- CreateTable: administrative_areas
CREATE TABLE "administrative_areas" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "province" VARCHAR(120) NOT NULL,
    "district" VARCHAR(120) NOT NULL,
    "commune" VARCHAR(120) NOT NULL,

    CONSTRAINT "administrative_areas_pkey" PRIMARY KEY ("id")
);

-- CreateTable: admin_users
CREATE TABLE "admin_users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email" VARCHAR(255) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "role" VARCHAR(32) NOT NULL DEFAULT 'ADMIN',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable: flood_reports
CREATE TABLE "flood_reports" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "administrative_area_id" UUID NOT NULL,
    "area_flood_frequency" VARCHAR(32) NOT NULL,
    "road_flooded_before" BOOLEAN,
    "flood_date" DATE,
    "flood_date_type" VARCHAR(16),
    "flood_time_period" VARCHAR(32),
    "flood_depth" VARCHAR(64),
    "flood_duration" VARCHAR(64),
    "submitted_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verification_status" VARCHAR(24) NOT NULL DEFAULT 'Pending',
    "admin_notes" VARCHAR(1000),
    "reviewed_at" TIMESTAMPTZ(6),
    "reviewed_by_id" UUID,
    "submission_fingerprint" VARCHAR(64),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "flood_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable: flood_locations
CREATE TABLE "flood_locations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "flood_report_id" UUID NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "road_name" VARCHAR(160),
    "location_description" VARCHAR(500),
    "location" geography(Point, 4326) NOT NULL,

    CONSTRAINT "flood_locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable: dry_road_locations
CREATE TABLE "dry_road_locations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "flood_report_id" UUID NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "road_name" VARCHAR(160),
    "location" geography(Point, 4326) NOT NULL,

    CONSTRAINT "dry_road_locations_pkey" PRIMARY KEY ("id")
);

-- Indexes for administrative_areas
CREATE UNIQUE INDEX "administrative_areas_province_district_commune_key" ON "administrative_areas"("province", "district", "commune");
CREATE INDEX "administrative_areas_province_idx" ON "administrative_areas"("province");
CREATE INDEX "administrative_areas_province_district_idx" ON "administrative_areas"("province", "district");

-- Indexes for admin_users
CREATE UNIQUE INDEX "admin_users_email_key" ON "admin_users"("email");

-- Indexes for flood_reports
CREATE INDEX "flood_reports_admin_area_idx" ON "flood_reports"("administrative_area_id");
CREATE INDEX "flood_reports_verification_status_idx" ON "flood_reports"("verification_status");
CREATE INDEX "flood_reports_submitted_at_idx" ON "flood_reports"("submitted_at" DESC);
CREATE INDEX "flood_reports_flood_date_idx" ON "flood_reports"("flood_date");
CREATE INDEX "flood_reports_fingerprint_submitted_idx" ON "flood_reports"("submission_fingerprint", "submitted_at");

-- Indexes for flood_locations (including PostGIS GIST spatial index)
CREATE UNIQUE INDEX "flood_locations_flood_report_id_key" ON "flood_locations"("flood_report_id");
CREATE INDEX "flood_locations_location_gix" ON "flood_locations" USING GIST ("location");

-- Indexes for dry_road_locations (including PostGIS GIST spatial index)
CREATE UNIQUE INDEX "dry_road_locations_flood_report_id_key" ON "dry_road_locations"("flood_report_id");
CREATE INDEX "dry_road_locations_location_gix" ON "dry_road_locations" USING GIST ("location");

-- Foreign Keys
ALTER TABLE "flood_reports" ADD CONSTRAINT "flood_reports_administrative_area_id_fkey" FOREIGN KEY ("administrative_area_id") REFERENCES "administrative_areas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "flood_reports" ADD CONSTRAINT "flood_reports_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "flood_locations" ADD CONSTRAINT "flood_locations_flood_report_id_fkey" FOREIGN KEY ("flood_report_id") REFERENCES "flood_reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "dry_road_locations" ADD CONSTRAINT "dry_road_locations_flood_report_id_fkey" FOREIGN KEY ("flood_report_id") REFERENCES "flood_reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;
