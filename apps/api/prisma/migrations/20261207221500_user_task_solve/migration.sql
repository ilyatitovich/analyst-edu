-- CreateTable
CREATE TABLE "UserTaskSolve" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserTaskSolve_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UserTaskSolve_userId_createdAt_idx" ON "UserTaskSolve"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "UserTaskSolve_taskId_idx" ON "UserTaskSolve"("taskId");

-- CreateIndex
CREATE UNIQUE INDEX "UserTaskSolve_userId_taskId_key" ON "UserTaskSolve"("userId", "taskId");

-- AddForeignKey
ALTER TABLE "UserTaskSolve" ADD CONSTRAINT "UserTaskSolve_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserTaskSolve" ADD CONSTRAINT "UserTaskSolve_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill from existing passed submissions (one row per user/task).
INSERT INTO "UserTaskSolve" ("id", "userId", "taskId", "createdAt")
SELECT
  md5(s."userId" || ':' || s."taskId"),
  s."userId",
  s."taskId",
  MIN(s."createdAt")
FROM "Submission" s
WHERE s."status" = 'passed'
GROUP BY s."userId", s."taskId"
ON CONFLICT DO NOTHING;
