import "dotenv/config";
import { PrismaClient } from "../generated/prisma/client.ts";
import { spawnSync } from "node:child_process";

const db = new PrismaClient();
const email = "isolation-test@sweety.app";

async function cleanup() {
  const user = await db.user.findUnique({ where: { email } });
  if (user) {
    await db.glucoseReading.deleteMany({ where: { userId: user.id } });
    await db.user.delete({ where: { id: user.id } });
  }
}

try {
  await cleanup();
} finally {
  await db.$disconnect();
}

const create = spawnSync("node", ["tests/create-test-user.js"], { stdio: "inherit" });
if (create.status !== 0) process.exit(create.status ?? 1);

const test = spawnSync("node", ["tests/api-validation.js"], { stdio: "inherit" });

const db2 = new PrismaClient();
try {
  const user = await db2.user.findUnique({ where: { email } });
  if (user) {
    await db2.glucoseReading.deleteMany({ where: { userId: user.id } });
    await db2.user.delete({ where: { id: user.id } });
  }
  console.log("API test account cleanup complete.");
} finally {
  await db2.$disconnect();
}

process.exit(test.status ?? 1);
