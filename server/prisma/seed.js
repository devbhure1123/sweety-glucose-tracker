import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../generated/prisma/client.js";

const prisma = new PrismaClient();

async function main() {
  const email = "demo@sweety.app";
  const password = await bcrypt.hash("SweetyDemo@123", 12);

  const user = await prisma.user.upsert({
    where: { email },
    update: { name: "Sweety Demo", password },
    create: { name: "Sweety Demo", email, password, isVerified: true },
  });

  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const slots = [
    ["Morning (Fasting)", 98],
    ["After Breakfast", 142],
    ["After Lunch", 156],
    ["After Dinner", 128],
  ];

  for (const [slot, value] of slots) {
    await prisma.glucoseReading.upsert({
      where: {
        userId_date_slot: {
          userId: user.id,
          date: today,
          slot,
        },
      },
      update: { value },
      create: { userId: user.id, date: today, slot, value },
    });
  }

  console.log("Demo account ready:", email);
  console.log("Demo password: SweetyDemo@123");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
