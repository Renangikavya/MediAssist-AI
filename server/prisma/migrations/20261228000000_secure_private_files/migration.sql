-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

CREATE TYPE "UserRole" AS ENUM ('PATIENT', 'DOCTOR', 'ADMIN');
CREATE TYPE "PatientStatus" AS ENUM ('ACTIVE', 'INACTIVE');
CREATE TYPE "DoctorStatus" AS ENUM ('ACTIVE', 'INACTIVE');
CREATE TYPE "AppointmentType" AS ENUM ('NORMAL', 'SPECIAL');
CREATE TYPE "AppointmentStatus" AS ENUM ('PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED', 'NO_SHOW');
CREATE TYPE "PrescriptionStatus" AS ENUM ('ACTIVE', 'COMPLETED');
CREATE TYPE "MedicineStockStatus" AS ENUM ('AVAILABLE', 'LOW_STOCK', 'OUT_OF_STOCK');
CREATE TYPE "DoseStatus" AS ENUM ('PENDING', 'TAKEN', 'SKIPPED');
CREATE TYPE "ReportStatus" AS ENUM ('AVAILABLE', 'PROCESSING', 'VERIFIED', 'UPLOADED');
CREATE TYPE "DeliveryType" AS ENUM ('MEDICINE', 'REPORT');
CREATE TYPE "DeliveryStatus" AS ENUM ('REQUESTED', 'APPROVED', 'PREPARING', 'VERIFIED', 'OUT_FOR_DELIVERY', 'DISPATCHED', 'DELIVERED');
CREATE TYPE "RefillStatus" AS ENUM ('REQUESTED', 'APPROVED', 'REJECTED', 'FULFILLED');

CREATE TABLE "User" (
	"id" TEXT NOT NULL,
	"name" TEXT NOT NULL,
	"email" TEXT NOT NULL,
	"passwordHash" TEXT NOT NULL,
	"role" "UserRole" NOT NULL,
	"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
	"profilePhotoKey" TEXT,
	"profilePhotoMimeType" TEXT,
	CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Patient" (
	"id" TEXT NOT NULL,
	"userId" TEXT NOT NULL,
	"patientNumber" TEXT NOT NULL,
	"dateOfBirth" DATE NOT NULL,
	"gender" TEXT NOT NULL,
	"phone" TEXT NOT NULL,
	"address" TEXT NOT NULL,
	"emergencyContact" JSONB,
	"registeredAt" DATE NOT NULL,
	"status" "PatientStatus" NOT NULL,
	CONSTRAINT "Patient_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Doctor" (
	"id" TEXT NOT NULL,
	"userId" TEXT NOT NULL,
	"departmentId" TEXT NOT NULL,
	"specialization" TEXT NOT NULL,
	"experience" TEXT NOT NULL,
	"education" TEXT NOT NULL,
	"about" TEXT NOT NULL,
	"availableDays" TEXT[],
	"availableTime" TEXT NOT NULL,
	"slots" TEXT[],
	"status" "DoctorStatus" NOT NULL,
	"avatar" TEXT NOT NULL,
	CONSTRAINT "Doctor_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Department" (
	"id" TEXT NOT NULL,
	"name" TEXT NOT NULL,
	"slug" TEXT NOT NULL,
	"icon" TEXT NOT NULL,
	"description" TEXT NOT NULL,
	CONSTRAINT "Department_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "DoctorAvailability" (
	"id" TEXT NOT NULL,
	"doctorId" TEXT NOT NULL,
	"weekday" TEXT NOT NULL,
	"startTime" TEXT NOT NULL,
	"endTime" TEXT NOT NULL,
	"durationMinutes" INTEGER NOT NULL,
	CONSTRAINT "DoctorAvailability_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Appointment" (
	"id" TEXT NOT NULL,
	"appointmentNumber" TEXT NOT NULL,
	"patientId" TEXT NOT NULL,
	"doctorId" TEXT NOT NULL,
	"departmentId" TEXT NOT NULL,
	"date" DATE NOT NULL,
	"time" TEXT NOT NULL,
	"timeLabel" TEXT NOT NULL,
	"type" "AppointmentType" NOT NULL,
	"status" "AppointmentStatus" NOT NULL,
	"reason" TEXT NOT NULL,
	"createdAt" DATE NOT NULL,
	"rejectionReason" TEXT,
	CONSTRAINT "Appointment_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "MedicalRecord" (
	"id" TEXT NOT NULL,
	"patientId" TEXT NOT NULL,
	"doctorId" TEXT NOT NULL,
	"date" DATE NOT NULL,
	"department" TEXT NOT NULL,
	"items" TEXT[],
	"notes" TEXT NOT NULL,
	"followUpDate" DATE,
	CONSTRAINT "MedicalRecord_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Prescription" (
	"id" TEXT NOT NULL,
	"prescriptionNumber" TEXT NOT NULL,
	"patientId" TEXT NOT NULL,
	"doctorId" TEXT NOT NULL,
	"date" DATE NOT NULL,
	"status" "PrescriptionStatus" NOT NULL,
	CONSTRAINT "Prescription_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "PrescriptionMedicine" (
	"id" TEXT NOT NULL,
	"prescriptionId" TEXT NOT NULL,
	"medicineStockId" TEXT,
	"name" TEXT NOT NULL,
	"dosage" TEXT NOT NULL,
	"frequency" TEXT NOT NULL,
	"timing" TEXT NOT NULL,
	"duration" TEXT NOT NULL,
	"refillEligible" BOOLEAN NOT NULL,
	"hospitalIssued" BOOLEAN NOT NULL,
	"instructions" TEXT,
	CONSTRAINT "PrescriptionMedicine_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "DoseSchedule" (
	"id" TEXT NOT NULL,
	"patientId" TEXT NOT NULL,
	"prescriptionId" TEXT NOT NULL,
	"prescriptionMedicineId" TEXT,
	"medicineStockId" TEXT,
	"time" TEXT NOT NULL,
	"timeLabel" TEXT NOT NULL,
	"instruction" TEXT NOT NULL,
	"status" "DoseStatus" NOT NULL,
	"scheduleDate" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT "DoseSchedule_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "MedicineStock" (
	"id" TEXT NOT NULL,
	"name" TEXT NOT NULL,
	"stock" INTEGER NOT NULL,
	"status" "MedicineStockStatus" NOT NULL,
	CONSTRAINT "MedicineStock_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Report" (
	"id" TEXT NOT NULL,
	"reportNumber" TEXT NOT NULL,
	"patientId" TEXT NOT NULL,
	"doctorId" TEXT NOT NULL,
	"type" TEXT NOT NULL,
	"date" DATE NOT NULL,
	"status" "ReportStatus" NOT NULL,
	"summary" TEXT NOT NULL,
	"fileName" TEXT,
	"fileStorageKey" TEXT,
	"fileMimeType" TEXT,
	"fileSize" INTEGER,
	CONSTRAINT "Report_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Delivery" (
	"id" TEXT NOT NULL,
	"deliveryNumber" TEXT NOT NULL,
	"patientId" TEXT NOT NULL,
	"type" "DeliveryType" NOT NULL,
	"item" TEXT NOT NULL,
	"address" TEXT NOT NULL,
	"status" "DeliveryStatus" NOT NULL,
	"date" DATE NOT NULL,
	"steps" TEXT[],
	"refillRequestId" TEXT,
	"reportId" TEXT,
	CONSTRAINT "Delivery_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "RefillRequest" (
	"id" TEXT NOT NULL,
	"patientId" TEXT NOT NULL,
	"prescriptionId" TEXT NOT NULL,
	"prescriptionMedicineId" TEXT NOT NULL,
	"status" "RefillStatus" NOT NULL,
	"requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
	"updatedAt" TIMESTAMP(3) NOT NULL,
	"rejectionReason" TEXT,
	CONSTRAINT "RefillRequest_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Notification" (
	"id" TEXT NOT NULL,
	"userId" TEXT NOT NULL,
	"title" TEXT NOT NULL,
	"message" TEXT NOT NULL,
	"type" TEXT NOT NULL,
	"read" BOOLEAN NOT NULL DEFAULT false,
	"createdAt" TIMESTAMP(3) NOT NULL,
	CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "AuditLog" (
	"id" TEXT NOT NULL,
	"actorId" TEXT,
	"actorName" TEXT NOT NULL,
	"role" "UserRole" NOT NULL,
	"action" TEXT NOT NULL,
	"resource" TEXT NOT NULL,
	"createdAt" TIMESTAMP(3) NOT NULL,
	CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE INDEX "User_role_idx" ON "User"("role");
CREATE UNIQUE INDEX "Patient_userId_key" ON "Patient"("userId");
CREATE UNIQUE INDEX "Patient_patientNumber_key" ON "Patient"("patientNumber");
CREATE INDEX "Patient_status_idx" ON "Patient"("status");
CREATE UNIQUE INDEX "Doctor_userId_key" ON "Doctor"("userId");
CREATE INDEX "Doctor_departmentId_status_idx" ON "Doctor"("departmentId", "status");
CREATE UNIQUE INDEX "Department_slug_key" ON "Department"("slug");
CREATE INDEX "DoctorAvailability_weekday_idx" ON "DoctorAvailability"("weekday");
CREATE UNIQUE INDEX "DoctorAvailability_doctorId_weekday_startTime_key" ON "DoctorAvailability"("doctorId", "weekday", "startTime");
CREATE UNIQUE INDEX "Appointment_appointmentNumber_key" ON "Appointment"("appointmentNumber");
CREATE INDEX "Appointment_patientId_date_idx" ON "Appointment"("patientId", "date");
CREATE INDEX "Appointment_doctorId_date_time_idx" ON "Appointment"("doctorId", "date", "time");
CREATE INDEX "Appointment_status_date_idx" ON "Appointment"("status", "date");
CREATE INDEX "MedicalRecord_patientId_date_idx" ON "MedicalRecord"("patientId", "date");
CREATE INDEX "MedicalRecord_doctorId_date_idx" ON "MedicalRecord"("doctorId", "date");
CREATE UNIQUE INDEX "Prescription_prescriptionNumber_key" ON "Prescription"("prescriptionNumber");
CREATE INDEX "Prescription_patientId_date_idx" ON "Prescription"("patientId", "date");
CREATE INDEX "Prescription_doctorId_date_idx" ON "Prescription"("doctorId", "date");
CREATE INDEX "PrescriptionMedicine_prescriptionId_idx" ON "PrescriptionMedicine"("prescriptionId");
CREATE INDEX "PrescriptionMedicine_medicineStockId_idx" ON "PrescriptionMedicine"("medicineStockId");
CREATE INDEX "DoseSchedule_patientId_status_idx" ON "DoseSchedule"("patientId", "status");
CREATE INDEX "DoseSchedule_prescriptionId_idx" ON "DoseSchedule"("prescriptionId");
CREATE UNIQUE INDEX "MedicineStock_name_key" ON "MedicineStock"("name");
CREATE INDEX "MedicineStock_status_idx" ON "MedicineStock"("status");
CREATE UNIQUE INDEX "Report_reportNumber_key" ON "Report"("reportNumber");
CREATE INDEX "Report_patientId_date_idx" ON "Report"("patientId", "date");
CREATE INDEX "Report_doctorId_date_idx" ON "Report"("doctorId", "date");
CREATE INDEX "Report_status_date_idx" ON "Report"("status", "date");
CREATE UNIQUE INDEX "Delivery_deliveryNumber_key" ON "Delivery"("deliveryNumber");
CREATE UNIQUE INDEX "Delivery_refillRequestId_key" ON "Delivery"("refillRequestId");
CREATE UNIQUE INDEX "Delivery_reportId_key" ON "Delivery"("reportId");
CREATE INDEX "Delivery_patientId_date_idx" ON "Delivery"("patientId", "date");
CREATE INDEX "Delivery_status_date_idx" ON "Delivery"("status", "date");
CREATE INDEX "RefillRequest_patientId_status_requestedAt_idx" ON "RefillRequest"("patientId", "status", "requestedAt");
CREATE INDEX "RefillRequest_prescriptionId_idx" ON "RefillRequest"("prescriptionId");
CREATE INDEX "Notification_userId_read_createdAt_idx" ON "Notification"("userId", "read", "createdAt");
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");
CREATE INDEX "AuditLog_actorId_createdAt_idx" ON "AuditLog"("actorId", "createdAt");

ALTER TABLE "Patient" ADD CONSTRAINT "Patient_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Doctor" ADD CONSTRAINT "Doctor_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Doctor" ADD CONSTRAINT "Doctor_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "DoctorAvailability" ADD CONSTRAINT "DoctorAvailability_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "MedicalRecord" ADD CONSTRAINT "MedicalRecord_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "MedicalRecord" ADD CONSTRAINT "MedicalRecord_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Prescription" ADD CONSTRAINT "Prescription_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Prescription" ADD CONSTRAINT "Prescription_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PrescriptionMedicine" ADD CONSTRAINT "PrescriptionMedicine_prescriptionId_fkey" FOREIGN KEY ("prescriptionId") REFERENCES "Prescription"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PrescriptionMedicine" ADD CONSTRAINT "PrescriptionMedicine_medicineStockId_fkey" FOREIGN KEY ("medicineStockId") REFERENCES "MedicineStock"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "DoseSchedule" ADD CONSTRAINT "DoseSchedule_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DoseSchedule" ADD CONSTRAINT "DoseSchedule_prescriptionId_fkey" FOREIGN KEY ("prescriptionId") REFERENCES "Prescription"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DoseSchedule" ADD CONSTRAINT "DoseSchedule_prescriptionMedicineId_fkey" FOREIGN KEY ("prescriptionMedicineId") REFERENCES "PrescriptionMedicine"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "DoseSchedule" ADD CONSTRAINT "DoseSchedule_medicineStockId_fkey" FOREIGN KEY ("medicineStockId") REFERENCES "MedicineStock"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Report" ADD CONSTRAINT "Report_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Report" ADD CONSTRAINT "Report_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_refillRequestId_fkey" FOREIGN KEY ("refillRequestId") REFERENCES "RefillRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "Report"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "RefillRequest" ADD CONSTRAINT "RefillRequest_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "RefillRequest" ADD CONSTRAINT "RefillRequest_prescriptionId_fkey" FOREIGN KEY ("prescriptionId") REFERENCES "Prescription"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "RefillRequest" ADD CONSTRAINT "RefillRequest_prescriptionMedicineId_fkey" FOREIGN KEY ("prescriptionMedicineId") REFERENCES "PrescriptionMedicine"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;