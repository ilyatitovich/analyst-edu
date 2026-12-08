-- AlterTable
ALTER TABLE "Task" ADD COLUMN "sandboxMode" TEXT NOT NULL DEFAULT 'readonly';
ALTER TABLE "Task" ADD COLUMN "seedSql" TEXT;
ALTER TABLE "Task" ADD COLUMN "assertSql" TEXT;
