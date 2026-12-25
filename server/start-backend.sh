#!/bin/bash
set -e

BACKUP=$(ls -t .env.backup-* 2>/dev/null | head -1)
if [ -z "$BACKUP" ]; then
  echo "ERROR: Original .env backup nahi mila"
  exit 1
fi

echo "Restoring original Neon Pooler DATABASE_URL..."
node --input-type=module - "$BACKUP" <<'NODE'
import fs from "node:fs";
import dotenv from "dotenv";
const backup = process.argv[2];
const old = dotenv.parse(fs.readFileSync(backup));
let current = fs.readFileSync(".env", "utf8");
const value = old.DATABASE_URL;
if (!value) throw new Error("Backup mein DATABASE_URL missing hai");
current = current.replace(/^DATABASE_URL=.*$/m, `DATABASE_URL="${value}"`);
fs.writeFileSync(".env", current);
console.log("Original Pooler URL restored (hidden).");
NODE

echo "Starting backend..."
pnpm dev
