-- AlterTable: nullable first so existing rooms can be backfilled
ALTER TABLE "Room" ADD COLUMN "inviteCode" TEXT;

-- Backfill: 8 chars from a 32-symbol alphabet, bytes from the CSPRNG behind gen_random_uuid()
DO $$
DECLARE
  r RECORD;
  alphabet CONSTANT TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  candidate TEXT;
  raw BYTEA;
  i INT;
BEGIN
  FOR r IN SELECT "id" FROM "Room" WHERE "inviteCode" IS NULL LOOP
    LOOP
      raw := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
      candidate := '';
      FOR i IN 0..7 LOOP
        candidate := candidate || substr(alphabet, (get_byte(raw, i) % 32) + 1, 1);
      END LOOP;
      EXIT WHEN NOT EXISTS (SELECT 1 FROM "Room" WHERE "inviteCode" = candidate);
    END LOOP;
    UPDATE "Room" SET "inviteCode" = candidate WHERE "id" = r."id";
  END LOOP;
END $$;

ALTER TABLE "Room" ALTER COLUMN "inviteCode" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Room_inviteCode_key" ON "Room"("inviteCode");
