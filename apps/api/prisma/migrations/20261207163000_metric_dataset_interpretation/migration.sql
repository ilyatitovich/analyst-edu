-- AlterTable
ALTER TABLE "Metric" ADD COLUMN "interpretation" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Metric" ADD COLUMN "dataset" TEXT NOT NULL DEFAULT 'ecommerce';

-- CreateIndex
CREATE INDEX "Metric_dataset_idx" ON "Metric"("dataset");
