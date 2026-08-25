import { Router } from "express";
import multer from "multer";
import { parse } from "csv-parse/sync";
import { requireAuth } from "../middleware/requireAuth";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function extractEmails(raw: string): string[] {
  // Handles both a proper CSV (any column containing an email) and a
  // plain newline/comma-separated text blob of addresses.
  let candidates: string[] = [];

  try {
    const rows: string[][] = parse(raw, { skip_empty_lines: true, relax_column_count: true });
    candidates = rows.flat();
  } catch {
    candidates = raw.split(/[\s,;]+/);
  }

  const emails = candidates.map((c) => c.trim()).filter((c) => EMAIL_REGEX.test(c));

  return Array.from(new Set(emails)); // de-dupe
}

router.post("/leads/upload", requireAuth, upload.single("file"), (req, res) => {
  const raw = req.file ? req.file.buffer.toString("utf-8") : (req.body?.text as string | undefined);

  if (!raw) {
    return res.status(400).json({ error: "Provide a file upload (field 'file') or a 'text' body field" });
  }

  const emails = extractEmails(raw);
  res.json({ emails, count: emails.length });
});

export default router;