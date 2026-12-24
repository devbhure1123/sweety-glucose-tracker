import test from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";

const slots = [
  "Morning (Fasting)",
  "After Breakfast",
  "After Lunch",
  "After Dinner",
];

const schema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slot: z.enum(slots),
  value: z.number().int().min(40).max(600),
});

test("accepts valid glucose reading", () => {
  assert.equal(schema.safeParse({
    date: "2026-12-24",
    slot: "Morning (Fasting)",
    value: 100,
  }).success, true);
});

test("rejects glucose below 40", () => {
  assert.equal(schema.safeParse({
    date: "2026-12-24",
    slot: "Morning (Fasting)",
    value: 39,
  }).success, false);
});

test("rejects glucose above 600", () => {
  assert.equal(schema.safeParse({
    date: "2026-12-24",
    slot: "Morning (Fasting)",
    value: 601,
  }).success, false);
});

test("rejects decimal glucose value", () => {
  assert.equal(schema.safeParse({
    date: "2026-12-24",
    slot: "Morning (Fasting)",
    value: 100.5,
  }).success, false);
});

test("rejects invalid slot", () => {
  assert.equal(schema.safeParse({
    date: "2026-12-24",
    slot: "Night",
    value: 100,
  }).success, false);
});

test("rejects malformed date", () => {
  assert.equal(schema.safeParse({
    date: "24-12-2026",
    slot: "Morning (Fasting)",
    value: 100,
  }).success, false);
});
