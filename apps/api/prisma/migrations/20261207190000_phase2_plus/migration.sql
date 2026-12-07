-- Phase 2+: runtimes, variable checks, user datasets, discussions.

CREATE TYPE "TaskRuntime" AS ENUM ('sql', 'python', 'excel');

ALTER TYPE "CheckMode" ADD VALUE 'variable';

ALTER TABLE "Task"
  ADD COLUMN "runtime" "TaskRuntime" NOT NULL DEFAULT 'sql',
  ADD COLUMN "answerJson" JSONB,
  ADD COLUMN "expectedVariable" TEXT;

CREATE INDEX "Task_runtime_idx" ON "Task"("runtime");

CREATE TABLE IF NOT EXISTS "UserDataset" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "schemaName" TEXT NOT NULL,
  "tableName" TEXT NOT NULL DEFAULT 'data',
  "columns" JSONB NOT NULL DEFAULT '[]',
  "rowCount" INTEGER NOT NULL DEFAULT 0,
  "isPublic" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "UserDataset_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "UserDataset_userId_slug_key" ON "UserDataset"("userId", "slug");
CREATE UNIQUE INDEX IF NOT EXISTS "UserDataset_schemaName_key" ON "UserDataset"("schemaName");
CREATE INDEX IF NOT EXISTS "UserDataset_userId_idx" ON "UserDataset"("userId");
CREATE INDEX IF NOT EXISTS "UserDataset_isPublic_idx" ON "UserDataset"("isPublic");

ALTER TABLE "UserDataset"
  ADD CONSTRAINT "UserDataset_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "DiscussionPost" (
  "id" TEXT NOT NULL,
  "taskId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "DiscussionPost_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "DiscussionPost_taskId_createdAt_idx" ON "DiscussionPost"("taskId", "createdAt");
CREATE INDEX IF NOT EXISTS "DiscussionPost_userId_idx" ON "DiscussionPost"("userId");

ALTER TABLE "DiscussionPost"
  ADD CONSTRAINT "DiscussionPost_taskId_fkey"
  FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "DiscussionPost"
  ADD CONSTRAINT "DiscussionPost_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
