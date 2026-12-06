-- CreateTable
CREATE TABLE "ChallengeCompletion" (
    "id" TEXT NOT NULL,
    "learnerId" TEXT NOT NULL,
    "challengeId" TEXT NOT NULL,
    "lessonId" TEXT NOT NULL,
    "solvedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChallengeCompletion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReviewItem" (
    "id" TEXT NOT NULL,
    "learnerId" TEXT NOT NULL,
    "questionKey" TEXT NOT NULL,
    "lessonId" TEXT NOT NULL,
    "misses" INTEGER NOT NULL DEFAULT 1,
    "correctStreak" INTEGER NOT NULL DEFAULT 0,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReviewItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ChallengeCompletion_learnerId_idx" ON "ChallengeCompletion"("learnerId");

-- CreateIndex
CREATE UNIQUE INDEX "ChallengeCompletion_learnerId_challengeId_key" ON "ChallengeCompletion"("learnerId", "challengeId");

-- CreateIndex
CREATE INDEX "ReviewItem_learnerId_idx" ON "ReviewItem"("learnerId");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewItem_learnerId_questionKey_key" ON "ReviewItem"("learnerId", "questionKey");

