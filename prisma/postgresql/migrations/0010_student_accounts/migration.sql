-- Additive only: existing students, attempts, answers and marks are not rewritten.
CREATE TABLE "StudentAccount" (
    "id" TEXT NOT NULL,
    "rollNumber" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "photo" TEXT,
    "passwordHash" TEXT,
    "sessionVersion" INTEGER NOT NULL DEFAULT 0,
    "failedLogins" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StudentAccount_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "StudentAccount_rollNumber_key" ON "StudentAccount"("rollNumber");
ALTER TABLE "Student" ADD COLUMN "accountId" TEXT;
CREATE INDEX "Student_accountId_idx" ON "Student"("accountId");
ALTER TABLE "Student" ADD CONSTRAINT "Student_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "StudentAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- "CSD 251005", "CSD-251005" and "csd251005" are one student. Anything else waits for a lecturer to correct it.
INSERT INTO "StudentAccount" ("id", "rollNumber", "name")
SELECT 'acct' || LOWER(r."roll"), r."roll",
  (SELECT s."name" FROM "Student" s WHERE UPPER(REPLACE(REPLACE(s."rollNumber", ' ', ''), '-', '')) = r."roll"
   ORDER BY (SELECT COUNT(*) FROM "QuizAttempt" a WHERE a."studentId" = s."id") DESC, s."id" LIMIT 1)
FROM (SELECT DISTINCT UPPER(REPLACE(REPLACE("rollNumber", ' ', ''), '-', '')) AS "roll" FROM "Student" WHERE UPPER(REPLACE(REPLACE("rollNumber", ' ', ''), '-', '')) ~ '^[A-Z]{3}[0-9]{6}$') r;
UPDATE "Student" SET "accountId" = (SELECT c."id" FROM "StudentAccount" c WHERE c."rollNumber" = UPPER(REPLACE(REPLACE("Student"."rollNumber", ' ', ''), '-', '')));
