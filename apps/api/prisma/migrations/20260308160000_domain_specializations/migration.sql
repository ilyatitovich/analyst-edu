-- Domain overlays on career paths + enrollment personalization

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "focusedPathSlug" TEXT;

ALTER TABLE "CareerPathBlock" ADD COLUMN IF NOT EXISTS "domainSlug" TEXT;

CREATE INDEX IF NOT EXISTS "CareerPathBlock_pathId_domainSlug_idx"
  ON "CareerPathBlock"("pathId", "domainSlug");

CREATE TABLE IF NOT EXISTS "DomainSpecialization" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "roles" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "dataset" TEXT,
  "metricSlugs" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "insertAfter" TEXT NOT NULL,
  "portfolioTaskIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "portfolioTaskSlugs" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "DomainSpecialization_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "DomainSpecialization_slug_key"
  ON "DomainSpecialization"("slug");

ALTER TABLE "PathEnrollment" ADD COLUMN IF NOT EXISTS "domainSlug" TEXT;
ALTER TABLE "PathEnrollment" ADD COLUMN IF NOT EXISTS "experienceLevel" TEXT;
ALTER TABLE "PathEnrollment" ADD COLUMN IF NOT EXISTS "preferencesJson" JSONB;
