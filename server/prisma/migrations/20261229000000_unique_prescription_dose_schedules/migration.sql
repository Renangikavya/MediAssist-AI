WITH duplicate_schedules AS (
  SELECT "id", ROW_NUMBER() OVER (
    PARTITION BY "prescriptionMedicineId", "scheduleDate", "time"
    ORDER BY "id"
  ) AS duplicate_number
  FROM "DoseSchedule"
  WHERE "prescriptionMedicineId" IS NOT NULL
)
DELETE FROM "DoseSchedule"
WHERE "id" IN (
  SELECT "id" FROM duplicate_schedules WHERE duplicate_number > 1
);

CREATE UNIQUE INDEX "DoseSchedule_prescriptionMedicineId_scheduleDate_time_key"
ON "DoseSchedule"("prescriptionMedicineId", "scheduleDate", "time");