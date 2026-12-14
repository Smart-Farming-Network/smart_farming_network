CREATE TABLE "SFMInterest" (
    "id" UUID NOT NULL,
    "category" VARCHAR(20) NOT NULL,
    "fullName" VARCHAR(150) NOT NULL,
    "organisation" VARCHAR(200),
    "email" VARCHAR(254) NOT NULL,
    "phone" VARCHAR(50) NOT NULL,
    "country" VARCHAR(100) NOT NULL,
    "location" VARCHAR(150) NOT NULL,
    "occupation" VARCHAR(300) NOT NULL,
    "volunteerAreas" TEXT[],
    "representRegion" VARCHAR(200),
    "network" TEXT,
    "partnerInterests" TEXT[],
    "motivation" TEXT NOT NULL,
    "contribution" TEXT,
    "profileLink" VARCHAR(300),
    "adminNotified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SFMInterest_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "SFMInterest_category_createdAt_idx" ON "SFMInterest"("category", "createdAt");
CREATE INDEX "SFMInterest_email_idx" ON "SFMInterest"("email");
