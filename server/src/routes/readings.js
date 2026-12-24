import express from "express";
import { PrismaClient } from "../../generated/prisma/client.ts";
import auth from "../middleware/auth.js";

const router = express.Router();
const prisma = new PrismaClient();

const slots = [
  "Morning (Fasting)",
  "After Breakfast",
  "After Lunch",
  "After Dinner",
];

router.use(auth);

router.get("/", async (req, res) => {
  try {
    const readings = await prisma.glucoseReading.findMany({
      where: { userId: req.user.id },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    });

    res.json(readings);
  } catch {
    res.status(500).json({ message: "Could not fetch readings." });
  }
});

router.post("/", async (req, res) => {
  try {
    const { date, slot, value } = req.body;

    if (!date || !slot || value === undefined) {
      return res.status(400).json({ message: "Date, slot and value are required." });
    }

    if (!slots.includes(slot)) {
      return res.status(400).json({ message: "Invalid reading slot." });
    }

    if (!Number.isInteger(value) || value < 40 || value > 600) {
      return res.status(400).json({ message: "Glucose must be an integer between 40 and 600 mg/dL." });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ message: "Invalid date format." });
    }

    const parsedDate = new Date(`${date}T00:00:00.000Z`);
    if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
      return res.status(400).json({ message: "Invalid calendar date." });
    }

    const today = new Date();
    const todayString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    if (date > todayString) {
      return res.status(400).json({ message: "Future dates are not allowed." });
    }

    const count = await prisma.glucoseReading.count({
      where: { userId: req.user.id, date: parsedDate },
    });

    if (count >= 4) {
      return res.status(400).json({ message: "Maximum 4 readings per day." });
    }

    const reading = await prisma.glucoseReading.create({
      data: { userId: req.user.id, date: parsedDate, slot, value },
    });

    res.status(201).json(reading);
  } catch (err) {
    if (err.code === "P2002") {
      return res.status(409).json({ message: "A reading already exists for this date and slot." });
    }

    res.status(500).json({ message: "Could not save reading." });
  }
});


router.put("/:id", async (req, res) => {
  try {
    const { date, slot, value } = req.body;
    if (!date || !slot || value === undefined)
      return res.status(400).json({ message: "Date, slot and value are required." });
    if (!slots.includes(slot))
      return res.status(400).json({ message: "Invalid reading slot." });
    if (!Number.isInteger(value) || value < 40 || value > 600)
      return res.status(400).json({ message: "Glucose must be an integer between 40 and 600 mg/dL." });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date))
      return res.status(400).json({ message: "Invalid date format." });

    const parsedDate = new Date(`${date}T00:00:00.000Z`);
    if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date)
      return res.status(400).json({ message: "Invalid calendar date." });

    const today = new Date();
    const todayString = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`;
    if (date > todayString)
      return res.status(400).json({ message: "Future dates are not allowed." });

    const existing = await prisma.glucoseReading.findFirst({
      where: { id: req.params.id, userId: req.user.id }
    });
    if (!existing) return res.status(404).json({ message: "Reading not found." });

    const count = await prisma.glucoseReading.count({
      where: { userId: req.user.id, date: parsedDate, id: { not: req.params.id } }
    });
    if (count >= 4) return res.status(400).json({ message: "Maximum 4 readings per day." });

    const updated = await prisma.glucoseReading.update({
      where: { id: req.params.id },
      data: { date: parsedDate, slot, value }
    });
    res.json(updated);
  } catch (err) {
    if (err.code === "P2002")
      return res.status(409).json({ message: "A reading already exists for this date and slot." });
    res.status(500).json({ message: "Could not update reading." });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const existing = await prisma.glucoseReading.findFirst({
      where: { id: req.params.id, userId: req.user.id }
    });
    if (!existing) return res.status(404).json({ message: "Reading not found." });

    await prisma.glucoseReading.delete({ where: { id: req.params.id } });
    res.json({ message: "Reading deleted successfully." });
  } catch {
    res.status(500).json({ message: "Could not delete reading." });
  }
});

export default router;
