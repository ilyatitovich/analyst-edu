-- AlterTable: add nullable username + isProfilePublic first
ALTER TABLE "User" ADD COLUMN "username" TEXT;
ALTER TABLE "User" ADD COLUMN "isProfilePublic" BOOLEAN NOT NULL DEFAULT true;

-- Backfill usernames from email local-part or displayName, then uniquify
WITH seeded AS (
  SELECT
    id,
    lower(
      regexp_replace(
        regexp_replace(
          coalesce(
            nullif(split_part(coalesce(email, ''), '@', 1), ''),
            coalesce("displayName", 'user')
          ),
          '[^a-zA-Z0-9-]+',
          '-',
          'g'
        ),
        '(^-+|-+$)',
        '',
        'g'
      )
    ) AS raw_slug
  FROM "User"
),
normalized AS (
  SELECT
    id,
    CASE
      WHEN raw_slug IS NULL OR raw_slug = '' OR length(raw_slug) < 2 THEN 'user'
      WHEN raw_slug IN ('me', 'settings', 'admin', 'api', 'login', 'logout', 'profile', 'profiles', 'u', 'user', 'users')
        THEN 'user'
      ELSE left(raw_slug, 30)
    END AS base_slug
  FROM seeded
),
with_suffix AS (
  SELECT
    id,
    base_slug || '-' || left(id, 6) AS username
  FROM normalized
)
UPDATE "User" AS u
SET username = w.username
FROM with_suffix AS w
WHERE u.id = w.id;

-- Enforce NOT NULL + unique
ALTER TABLE "User" ALTER COLUMN "username" SET NOT NULL;
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
