-- AlterEnum
ALTER TYPE "TaskKind" ADD VALUE IF NOT EXISTS 'notebook';

-- AlterEnum
ALTER TYPE "CheckMode" ADD VALUE IF NOT EXISTS 'function';
ALTER TYPE "CheckMode" ADD VALUE IF NOT EXISTS 'chart';

-- AlterEnum
ALTER TYPE "ProjectStepKind" ADD VALUE IF NOT EXISTS 'python';

-- AlterTable Task
ALTER TABLE "Task" ADD COLUMN IF NOT EXISTS "roles" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Task" ADD COLUMN IF NOT EXISTS "competencies" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Task" ADD COLUMN IF NOT EXISTS "answersJson" JSONB;
ALTER TABLE "Task" ADD COLUMN IF NOT EXISTS "expectedFunction" TEXT;
ALTER TABLE "Task" ADD COLUMN IF NOT EXISTS "chartJson" JSONB;
ALTER TABLE "Task" ADD COLUMN IF NOT EXISTS "testsJson" JSONB;
ALTER TABLE "Task" ADD COLUMN IF NOT EXISTS "notebookJson" JSONB;

-- AlterTable Metric
ALTER TABLE "Metric" ADD COLUMN IF NOT EXISTS "roles" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Metric" ADD COLUMN IF NOT EXISTS "parentSlug" TEXT;
ALTER TABLE "Metric" ADD COLUMN IF NOT EXISTS "childrenSlugs" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Metric" ADD COLUMN IF NOT EXISTS "interviewQuestions" TEXT[] DEFAULT ARRAY[]::TEXT[];

CREATE INDEX IF NOT EXISTS "Metric_parentSlug_idx" ON "Metric"("parentSlug");

-- CreateTable Notebook
CREATE TABLE IF NOT EXISTS "Notebook" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "dataset" TEXT,
    "cellsJson" JSONB NOT NULL DEFAULT '[]',
    "taskId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Notebook_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "Notebook_userId_updatedAt_idx" ON "Notebook"("userId", "updatedAt");
CREATE INDEX IF NOT EXISTS "Notebook_taskId_idx" ON "Notebook"("taskId");

-- CreateTable CareerPath
CREATE TABLE IF NOT EXISTS "CareerPath" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "competenciesJson" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CareerPath_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "CareerPath_slug_key" ON "CareerPath"("slug");

-- CreateTable CareerPathItem
CREATE TABLE IF NOT EXISTS "CareerPathItem" (
    "id" TEXT NOT NULL,
    "pathId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "ref" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "competency" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "taskId" TEXT,
    "skillSlug" TEXT,

    CONSTRAINT "CareerPathItem_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "CareerPathItem_pathId_sortOrder_idx" ON "CareerPathItem"("pathId", "sortOrder");
CREATE INDEX IF NOT EXISTS "CareerPathItem_taskId_idx" ON "CareerPathItem"("taskId");

-- Foreign keys
DO $$ BEGIN
  ALTER TABLE "Notebook" ADD CONSTRAINT "Notebook_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "Notebook" ADD CONSTRAINT "Notebook_taskId_fkey"
    FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "CareerPathItem" ADD CONSTRAINT "CareerPathItem_pathId_fkey"
    FOREIGN KEY ("pathId") REFERENCES "CareerPath"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "CareerPathItem" ADD CONSTRAINT "CareerPathItem_taskId_fkey"
    FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
