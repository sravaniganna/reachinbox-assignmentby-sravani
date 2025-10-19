import express from "express";
import { searchEmails } from "../services/elasticService";
const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const { q, accountId, folder, size, from } = req.query;
    const results = await searchEmails({
      q: q as string | undefined,
      accountId: accountId as string|undefined,
      folder: folder as string|undefined,
      size: size ? Number(size) : undefined,
      from: from ? Number(from) : undefined
    });
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: (err as any)?.toString?.() });
  }
});

export default router;
