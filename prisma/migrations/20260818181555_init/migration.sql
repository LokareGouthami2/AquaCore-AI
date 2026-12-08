-- CreateEnum
CREATE TYPE "Role" AS ENUM ('COACH_ADMIN', 'PARENT', 'STUDENT');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE', 'OTHER');

-- CreateEnum
CREATE TYPE "SwimmingLevel" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'COMPETITIVE', 'ELITE');

-- CreateEnum
CREATE TYPE "RecordSource" AS ENUM ('COACH_UPLOAD', 'PARENT_ENTRY', 'MANUAL_COACH_ENTRY');

-- CreateEnum
CREATE TYPE "ImportStatus" AS ENUM ('PENDING', 'PROCESSING', 'DONE', 'FAILED');

-- CreateEnum
CREATE TYPE "ProcessingStatus" AS ENUM ('PENDING', 'PROCESSING', 'DONE', 'FAILED');

-- CreateEnum
CREATE TYPE "FaultSeverity" AS ENUM ('MINOR', 'MODERATE', 'MAJOR');

-- CreateEnum
CREATE TYPE "CorrectionStatus" AS ENUM ('OPEN', 'RESOLVED');

-- CreateEnum
CREATE TYPE "GoalStatus" AS ENUM ('ACTIVE', 'ACHIEVED', 'MISSED', 'ABANDONED');

-- CreateEnum
CREATE TYPE "AlertSeverity" AS ENUM ('GOOD', 'NEEDS_ATTENTION', 'ALERT');

-- CreateEnum
CREATE TYPE "AlertType" AS ENUM ('HIGH_PHYSICAL_LOAD', 'LOW_SLEEP', 'DECLINING_PERFORMANCE', 'REPEATED_TECHNICAL_ISSUE', 'LOW_ATTENDANCE', 'MENTAL_LOAD', 'OTHER');

-- CreateEnum
CREATE TYPE "InsightType" AS ENUM ('SUMMARY', 'TREND', 'RECOMMENDATION_FLAG', 'ALERT');

-- CreateEnum
CREATE TYPE "ResolvedStatus" AS ENUM ('OPEN', 'ACKNOWLEDGED', 'RESOLVED');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('DRAFT', 'APPROVED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ParentStudentLink" (
    "id" TEXT NOT NULL,
    "parentId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ParentStudentLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Student" (
    "id" TEXT NOT NULL,
    "studentCode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "dob" TIMESTAMP(3),
    "gender" "Gender",
    "batch" TEXT,
    "swimmingLevel" "SwimmingLevel" NOT NULL DEFAULT 'BEGINNER',
    "experienceYears" DOUBLE PRECISION,
    "mainStrokes" TEXT[],
    "mainEvents" TEXT[],
    "active" BOOLEAN NOT NULL DEFAULT true,
    "photoUrl" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT,

    CONSTRAINT "Student_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventTiming" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "timingSeconds" DOUBLE PRECISION NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "source" "RecordSource" NOT NULL,
    "meetName" TEXT,
    "notes" TEXT,
    "authorUserId" TEXT,
    "importBatchId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventTiming_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PhysicalRecord" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "height" DOUBLE PRECISION,
    "weight" DOUBLE PRECISION,
    "bodyMeasurements" JSONB,
    "physicalLoad" DOUBLE PRECISION,
    "mentalLoad" DOUBLE PRECISION,
    "sleepHours" DOUBLE PRECISION,
    "source" "RecordSource" NOT NULL,
    "authorUserId" TEXT,
    "importBatchId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PhysicalRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoachObservation" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "effortRating" INTEGER,
    "disciplineRating" INTEGER,
    "focusRating" INTEGER,
    "attendance" BOOLEAN,
    "note" TEXT,
    "technicalProblem" TEXT,
    "authorUserId" TEXT NOT NULL,
    "visibleToParent" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CoachObservation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Correction" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "description" TEXT NOT NULL,
    "status" "CorrectionStatus" NOT NULL DEFAULT 'OPEN',
    "relatedStrokeLabAnalysisId" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "authorUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Correction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Goal" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "targetEvent" TEXT,
    "targetValueSeconds" DOUBLE PRECISION,
    "targetDate" TIMESTAMP(3),
    "status" "GoalStatus" NOT NULL DEFAULT 'ACTIVE',
    "authorUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Goal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Competition" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "location" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Competition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompetitionResult" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "competitionId" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "resultSeconds" DOUBLE PRECISION,
    "placement" INTEGER,
    "raceObservation" TEXT,
    "qualificationTarget" TEXT,
    "approvedForParent" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompetitionResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExcelImportBatch" (
    "id" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "storageUrl" TEXT NOT NULL,
    "uploadedByUserId" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "ImportStatus" NOT NULL DEFAULT 'PENDING',
    "totalRecords" INTEGER NOT NULL DEFAULT 0,
    "successCount" INTEGER NOT NULL DEFAULT 0,
    "errorCount" INTEGER NOT NULL DEFAULT 0,
    "columnMapping" JSONB NOT NULL,
    "errorLog" JSONB,
    "processedAt" TIMESTAMP(3),

    CONSTRAINT "ExcelImportBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StrokeLabVideo" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "storageUrl" TEXT NOT NULL,
    "durationSeconds" DOUBLE PRECISION,
    "frameRate" DOUBLE PRECISION,
    "processingStatus" "ProcessingStatus" NOT NULL DEFAULT 'PENDING',
    "processingError" TEXT,
    "uploadedByUserId" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StrokeLabVideo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StrokeLabAnalysis" (
    "id" TEXT NOT NULL,
    "videoId" TEXT NOT NULL,
    "strokeTempoHz" DOUBLE PRECISION,
    "bodyRollDeg" DOUBLE PRECISION,
    "breathingRatePerMin" DOUBLE PRECISION,
    "recoverySymmetryPct" DOUBLE PRECISION,
    "landmarkDataUrl" TEXT NOT NULL,
    "frameCount" INTEGER,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StrokeLabAnalysis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StrokeLabFault" (
    "id" TEXT NOT NULL,
    "analysisId" TEXT NOT NULL,
    "faultType" TEXT NOT NULL,
    "severity" "FaultSeverity" NOT NULL,
    "timestampInVideo" DOUBLE PRECISION NOT NULL,
    "note" TEXT,
    "taggedByUserId" TEXT NOT NULL,
    "correctionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StrokeLabFault_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIInsight" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "type" "InsightType" NOT NULL,
    "severity" "AlertSeverity" NOT NULL DEFAULT 'GOOD',
    "message" TEXT NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sourceDataRefs" JSONB NOT NULL,
    "resolvedStatus" "ResolvedStatus" NOT NULL DEFAULT 'OPEN',

    CONSTRAINT "AIInsight_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Alert" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "type" "AlertType" NOT NULL,
    "severity" "AlertSeverity" NOT NULL,
    "message" TEXT NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sourceDataRefs" JSONB NOT NULL,
    "resolvedStatus" "ResolvedStatus" NOT NULL DEFAULT 'OPEN',

    CONSTRAINT "Alert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MonthlyReport" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "month" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "generatedContentJSON" JSONB NOT NULL,
    "coachEditedContentJSON" JSONB,
    "status" "ReportStatus" NOT NULL DEFAULT 'DRAFT',
    "approvedByUserId" TEXT,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MonthlyReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "diff" JSONB,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE INDEX "ParentStudentLink_studentId_idx" ON "ParentStudentLink"("studentId");

-- CreateIndex
CREATE UNIQUE INDEX "ParentStudentLink_parentId_studentId_key" ON "ParentStudentLink"("parentId", "studentId");

-- CreateIndex
CREATE UNIQUE INDEX "Student_studentCode_key" ON "Student"("studentCode");

-- CreateIndex
CREATE UNIQUE INDEX "Student_userId_key" ON "Student"("userId");

-- CreateIndex
CREATE INDEX "Student_batch_idx" ON "Student"("batch");

-- CreateIndex
CREATE INDEX "Student_active_idx" ON "Student"("active");

-- CreateIndex
CREATE INDEX "EventTiming_studentId_event_date_idx" ON "EventTiming"("studentId", "event", "date");

-- CreateIndex
CREATE INDEX "EventTiming_studentId_date_idx" ON "EventTiming"("studentId", "date");

-- CreateIndex
CREATE INDEX "PhysicalRecord_studentId_date_idx" ON "PhysicalRecord"("studentId", "date");

-- CreateIndex
CREATE INDEX "CoachObservation_studentId_date_idx" ON "CoachObservation"("studentId", "date");

-- CreateIndex
CREATE INDEX "Correction_studentId_status_idx" ON "Correction"("studentId", "status");

-- CreateIndex
CREATE INDEX "Goal_studentId_status_idx" ON "Goal"("studentId", "status");

-- CreateIndex
CREATE INDEX "CompetitionResult_studentId_idx" ON "CompetitionResult"("studentId");

-- CreateIndex
CREATE INDEX "CompetitionResult_competitionId_idx" ON "CompetitionResult"("competitionId");

-- CreateIndex
CREATE INDEX "ExcelImportBatch_status_idx" ON "ExcelImportBatch"("status");

-- CreateIndex
CREATE INDEX "StrokeLabVideo_studentId_event_idx" ON "StrokeLabVideo"("studentId", "event");

-- CreateIndex
CREATE INDEX "StrokeLabVideo_processingStatus_idx" ON "StrokeLabVideo"("processingStatus");

-- CreateIndex
CREATE UNIQUE INDEX "StrokeLabAnalysis_videoId_key" ON "StrokeLabAnalysis"("videoId");

-- CreateIndex
CREATE INDEX "StrokeLabAnalysis_videoId_idx" ON "StrokeLabAnalysis"("videoId");

-- CreateIndex
CREATE INDEX "StrokeLabFault_analysisId_idx" ON "StrokeLabFault"("analysisId");

-- CreateIndex
CREATE INDEX "AIInsight_studentId_generatedAt_idx" ON "AIInsight"("studentId", "generatedAt");

-- CreateIndex
CREATE INDEX "Alert_studentId_resolvedStatus_idx" ON "Alert"("studentId", "resolvedStatus");

-- CreateIndex
CREATE INDEX "Alert_severity_resolvedStatus_idx" ON "Alert"("severity", "resolvedStatus");

-- CreateIndex
CREATE INDEX "MonthlyReport_studentId_status_idx" ON "MonthlyReport"("studentId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyReport_studentId_month_year_key" ON "MonthlyReport"("studentId", "month", "year");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "AuditLog_userId_timestamp_idx" ON "AuditLog"("userId", "timestamp");

-- AddForeignKey
ALTER TABLE "ParentStudentLink" ADD CONSTRAINT "ParentStudentLink_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParentStudentLink" ADD CONSTRAINT "ParentStudentLink_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Student" ADD CONSTRAINT "Student_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventTiming" ADD CONSTRAINT "EventTiming_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventTiming" ADD CONSTRAINT "EventTiming_authorUserId_fkey" FOREIGN KEY ("authorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventTiming" ADD CONSTRAINT "EventTiming_importBatchId_fkey" FOREIGN KEY ("importBatchId") REFERENCES "ExcelImportBatch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PhysicalRecord" ADD CONSTRAINT "PhysicalRecord_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PhysicalRecord" ADD CONSTRAINT "PhysicalRecord_authorUserId_fkey" FOREIGN KEY ("authorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PhysicalRecord" ADD CONSTRAINT "PhysicalRecord_importBatchId_fkey" FOREIGN KEY ("importBatchId") REFERENCES "ExcelImportBatch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachObservation" ADD CONSTRAINT "CoachObservation_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachObservation" ADD CONSTRAINT "CoachObservation_authorUserId_fkey" FOREIGN KEY ("authorUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Correction" ADD CONSTRAINT "Correction_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Correction" ADD CONSTRAINT "Correction_relatedStrokeLabAnalysisId_fkey" FOREIGN KEY ("relatedStrokeLabAnalysisId") REFERENCES "StrokeLabAnalysis"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Correction" ADD CONSTRAINT "Correction_authorUserId_fkey" FOREIGN KEY ("authorUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Goal" ADD CONSTRAINT "Goal_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Goal" ADD CONSTRAINT "Goal_authorUserId_fkey" FOREIGN KEY ("authorUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompetitionResult" ADD CONSTRAINT "CompetitionResult_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompetitionResult" ADD CONSTRAINT "CompetitionResult_competitionId_fkey" FOREIGN KEY ("competitionId") REFERENCES "Competition"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExcelImportBatch" ADD CONSTRAINT "ExcelImportBatch_uploadedByUserId_fkey" FOREIGN KEY ("uploadedByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StrokeLabVideo" ADD CONSTRAINT "StrokeLabVideo_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StrokeLabVideo" ADD CONSTRAINT "StrokeLabVideo_uploadedByUserId_fkey" FOREIGN KEY ("uploadedByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StrokeLabAnalysis" ADD CONSTRAINT "StrokeLabAnalysis_videoId_fkey" FOREIGN KEY ("videoId") REFERENCES "StrokeLabVideo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StrokeLabFault" ADD CONSTRAINT "StrokeLabFault_analysisId_fkey" FOREIGN KEY ("analysisId") REFERENCES "StrokeLabAnalysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StrokeLabFault" ADD CONSTRAINT "StrokeLabFault_taggedByUserId_fkey" FOREIGN KEY ("taggedByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StrokeLabFault" ADD CONSTRAINT "StrokeLabFault_correctionId_fkey" FOREIGN KEY ("correctionId") REFERENCES "Correction"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AIInsight" ADD CONSTRAINT "AIInsight_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alert" ADD CONSTRAINT "Alert_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyReport" ADD CONSTRAINT "MonthlyReport_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyReport" ADD CONSTRAINT "MonthlyReport_approvedByUserId_fkey" FOREIGN KEY ("approvedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
