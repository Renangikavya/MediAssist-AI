-- AlterTable
ALTER TABLE "User" ADD COLUMN "recoveryCodeHash" TEXT;

-- DropTable
DROP TABLE "PasswordResetToken";
