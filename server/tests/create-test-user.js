import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../generated/prisma/client.ts";

const db = new PrismaClient();
const email = "isolation-test@sweety.app";

try {
  const password = await bcrypt.hash("TestPass123!", 12);
  await db.user.upsert({
    where: { email },
    update: { password, isVerified: true },
    create: {
      name: "Isolation Test",
      email,
      password,
      isVerified: true,
    },
  });
  console.log("Verified API test user ready.");
} finally {
  await db.$disconnect();
}
