-- CreateTable
CREATE TABLE "CareerPathBlock" (
    "id" TEXT NOT NULL,
    "pathId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "competency" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "skillSlugs" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "assessmentTaskId" TEXT,
    "portfolioTaskIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "masteryRequired" INTEGER,

    CONSTRAINT "CareerPathBlock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PathEnrollment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "pathId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "currentBlockSlug" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PathEnrollment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BlockAttempt" (
    "id" TEXT NOT NULL,
    "enrollmentId" TEXT NOT NULL,
    "blockId" TEXT NOT NULL,
    "mockAttemptId" TEXT,
    "submissionId" TEXT,
    "passed" BOOLEAN NOT NULL DEFAULT false,
    "score" DOUBLE PRECISION,
    "mistakesJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BlockAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PortfolioArtifact" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "pathSlug" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "notebookId" TEXT,
    "visibility" TEXT NOT NULL DEFAULT 'public',
    "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PortfolioArtifact_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CareerPathBlock_pathId_sortOrder_idx" ON "CareerPathBlock"("pathId", "sortOrder");

-- CreateIndex
CREATE INDEX "CareerPathBlock_assessmentTaskId_idx" ON "CareerPathBlock"("assessmentTaskId");

-- CreateIndex
CREATE UNIQUE INDEX "CareerPathBlock_pathId_slug_key" ON "CareerPathBlock"("pathId", "slug");

-- CreateIndex
CREATE INDEX "PathEnrollment_pathId_idx" ON "PathEnrollment"("pathId");

-- CreateIndex
CREATE INDEX "PathEnrollment_userId_status_idx" ON "PathEnrollment"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "PathEnrollment_userId_pathId_key" ON "PathEnrollment"("userId", "pathId");

-- CreateIndex
CREATE INDEX "BlockAttempt_enrollmentId_blockId_idx" ON "BlockAttempt"("enrollmentId", "blockId");

-- CreateIndex
CREATE INDEX "BlockAttempt_blockId_idx" ON "BlockAttempt"("blockId");

-- CreateIndex
CREATE INDEX "PortfolioArtifact_userId_publishedAt_idx" ON "PortfolioArtifact"("userId", "publishedAt");

-- CreateIndex
CREATE INDEX "PortfolioArtifact_pathSlug_idx" ON "PortfolioArtifact"("pathSlug");

-- CreateIndex
CREATE INDEX "PortfolioArtifact_taskId_idx" ON "PortfolioArtifact"("taskId");

-- CreateIndex
CREATE UNIQUE INDEX "PortfolioArtifact_userId_taskId_key" ON "PortfolioArtifact"("userId", "taskId");

-- AddForeignKey
ALTER TABLE "CareerPathBlock" ADD CONSTRAINT "CareerPathBlock_pathId_fkey" FOREIGN KEY ("pathId") REFERENCES "CareerPath"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareerPathBlock" ADD CONSTRAINT "CareerPathBlock_assessmentTaskId_fkey" FOREIGN KEY ("assessmentTaskId") REFERENCES "Task"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PathEnrollment" ADD CONSTRAINT "PathEnrollment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PathEnrollment" ADD CONSTRAINT "PathEnrollment_pathId_fkey" FOREIGN KEY ("pathId") REFERENCES "CareerPath"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BlockAttempt" ADD CONSTRAINT "BlockAttempt_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "PathEnrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BlockAttempt" ADD CONSTRAINT "BlockAttempt_blockId_fkey" FOREIGN KEY ("blockId") REFERENCES "CareerPathBlock"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortfolioArtifact" ADD CONSTRAINT "PortfolioArtifact_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortfolioArtifact" ADD CONSTRAINT "PortfolioArtifact_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE CASCADE ON UPDATE CASCADE;
