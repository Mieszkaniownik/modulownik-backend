UPDATE "User" SET "nickname" = 'user-' || "id" WHERE "nickname" IS NULL OR btrim("nickname") = '';

UPDATE "User" u
SET "nickname" = left(u."nickname", 20) || '-' || u."id"
WHERE EXISTS (
  SELECT 1 FROM "User" o
  WHERE lower(o."nickname") = lower(u."nickname")
    AND (o."createdAt", o."id") < (u."createdAt", u."id")
);

ALTER TABLE "User" ALTER COLUMN "nickname" SET NOT NULL;

DROP INDEX IF EXISTS "User_studentId_key";

ALTER TABLE "User"
  DROP COLUMN "firstName",
  DROP COLUMN "lastName",
  DROP COLUMN "studentId";

CREATE UNIQUE INDEX "User_nickname_lower_key" ON "User" (lower("nickname"));
