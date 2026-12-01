CREATE TYPE "BulkEmailDeliveryStatus" AS ENUM ('PENDING', 'SENDING', 'SENT', 'FAILED', 'UNCONFIRMED');

CREATE TABLE "BulkEmailCampaign" (
    "id" UUID NOT NULL,
    "ownerId" TEXT NOT NULL,
    "subject" VARCHAR(200) NOT NULL,
    "html" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BulkEmailCampaign_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "BulkEmailCampaign_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "BulkEmailRecipient" (
    "campaignId" UUID NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "status" "BulkEmailDeliveryStatus" NOT NULL DEFAULT 'PENDING',
    "startedAt" TIMESTAMP(3),

    CONSTRAINT "BulkEmailRecipient_pkey" PRIMARY KEY ("campaignId", "email"),
    CONSTRAINT "BulkEmailRecipient_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "BulkEmailCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "BulkEmailCampaign_ownerId_createdAt_idx" ON "BulkEmailCampaign"("ownerId", "createdAt");
CREATE INDEX "BulkEmailRecipient_campaignId_status_email_idx" ON "BulkEmailRecipient"("campaignId", "status", "email");
