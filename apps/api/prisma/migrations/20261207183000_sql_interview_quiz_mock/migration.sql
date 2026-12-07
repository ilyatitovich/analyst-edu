-- AlterEnum
ALTER TYPE "TaskKind" ADD VALUE 'quiz';
ALTER TYPE "TaskKind" ADD VALUE 'mock';

-- AlterEnum
ALTER TYPE "CheckMode" ADD VALUE 'choice';

-- AlterEnum
ALTER TYPE "ProjectStepKind" ADD VALUE 'quiz';

-- AlterTable Task
ALTER TABLE "Task" ADD COLUMN "tags" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Task" ADD COLUMN "quizJson" JSONB;
ALTER TABLE "Task" ADD COLUMN "mockJson" JSONB;
ALTER TABLE "Task" ALTER COLUMN "datasetId" DROP NOT NULL;

-- AlterTable Submission
ALTER TABLE "Submission" ALTER COLUMN "dialect" DROP NOT NULL;
ALTER TABLE "Submission" ALTER COLUMN "sql" SET DEFAULT '';
ALTER TABLE "Submission" ADD COLUMN "answerJson" JSONB;
ALTER TABLE "Submission" ADD COLUMN "attemptId" TEXT;

-- CreateTable MockAttempt
CREATE TABLE "MockAttempt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deadline" TIMESTAMP(3) NOT NULL,
    "finishedAt" TIMESTAMP(3),
    "score" DOUBLE PRECISION,
    "resultsJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MockAttempt_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "MockAttempt_userId_taskId_idx" ON "MockAttempt"("userId", "taskId");
CREATE INDEX "MockAttempt_userId_startedAt_idx" ON "MockAttempt"("userId", "startedAt");
CREATE INDEX "Submission_attemptId_idx" ON "Submission"("attemptId");

ALTER TABLE "MockAttempt" ADD CONSTRAINT "MockAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MockAttempt" ADD CONSTRAINT "MockAttempt_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Submission" ADD CONSTRAINT "Submission_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "MockAttempt"("id") ON DELETE SET NULL ON UPDATE CASCADE;
