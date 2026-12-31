-- CreateTable
CREATE TABLE "TutorProgress" (
    "learnerId" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TutorProgress_pkey" PRIMARY KEY ("learnerId")
);
