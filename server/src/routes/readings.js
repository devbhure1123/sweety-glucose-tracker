import express from "express";
import { PrismaClient } from "../../generated/prisma/client.ts";
import auth from "../middleware/auth.js";
import { z } from "zod";

const router = express.Router();
const prisma = new PrismaClient();

const slots = [
  "Morning (Fasting)",
  "After Breakfast",
  "After Lunch",
  "After Dinner",
];

const readingSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slot: z.enum(slots),
  value: z.number().int().min(40).max(600),
});

function parseDate(date) {
  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date)
    return null;
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return date <= today ? parsed : null;
}

router.use(auth);

router.get("/", async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page || "1", 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit || "20", 10) || 20));
    const where = { userId: req.user.id };
    const total = await prisma.glucoseReading.count({ where });
    const readings = await prisma.glucoseReading.findMany({
      where,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
    });

    res.set("X-Total-Count", String(total));
    res.set("X-Page", String(page));
    res.set("X-Limit", String(limit));
    res.json(readings);
  } catch (err) {
    console.error("GET /api/readings ERROR:", err);
    res.status(500).json({ message: "Could not fetch readings." });
  }
});

router.post("/", async (req, res) => {
  try {
    const data = readingSchema.parse(req.body);
    const date = parseDate(data.date);
    if (!date) return res.status(400).json({ message: "Invalid date or future dates are not allowed." });

    const count = await prisma.glucoseReading.count({
      where: { userId: req.user.id, date },
    });
    if (count >= 4) return res.status(400).json({ message: "Maximum 4 readings per day." });

    const reading = await prisma.glucoseReading.create({
      data: { ...data, date, userId: req.user.id },
    });
    res.status(201).json(reading);
  } catch (err) {
    if (err.name === "ZodError") return res.status(400).json({ message: "Invalid reading data.", errors: err.issues });
    if (err.code === "P2002") return res.status(409).json({ message: "A reading already exists for this date and slot." });
    res.status(500).json({ message: "Could not save reading." });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const data = readingSchema.parse(req.body);
    const date = parseDate(data.date);
    if (!date) return res.status(400).json({ message: "Invalid date or future dates are not allowed." });

    const existing = await prisma.glucoseReading.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!existing) return res.status(404).json({ message: "Reading not found." });

    const count = await prisma.glucoseReading.count({
      where: { userId: req.user.id, date, id: { not: existing.id } },
    });
    if (count >= 4) return res.status(400).json({ message: "Maximum 4 readings per day." });

    const updated = await prisma.glucoseReading.update({
      where: { id: existing.id },
      data: { ...data, date },
    });
    res.json(updated);
  } catch (err) {
    if (err.name === "ZodError") return res.status(400).json({ message: "Invalid reading data.", errors: err.issues });
    if (err.code === "P2002") return res.status(409).json({ message: "A reading already exists for this date and slot." });
    res.status(500).json({ message: "Could not update reading." });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const existing = await prisma.glucoseReading.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!existing) return res.status(404).json({ message: "Reading not found." });

    await prisma.glucoseReading.delete({ where: { id: existing.id } });
    res.json({ message: "Reading deleted successfully." });
  } catch {
    res.status(500).json({ message: "Could not delete reading." });
  }
});

export default router;
