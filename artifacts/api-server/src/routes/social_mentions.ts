import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { db, socialMentionsTable, clientsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { CreateSocialMentionBody } from "@workspace/api-zod";

const router: IRouter = Router();

async function clientBelongsToUser(clientId: number, userId: string): Promise<boolean> {
  const [client] = await db
    .select({ id: clientsTable.id })
    .from(clientsTable)
    .where(and(eq(clientsTable.id, clientId), eq(clientsTable.userId, userId)));
  return !!client;
}

router.get("/clients/:clientId/social-mentions", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const clientId = parseInt(req.params.clientId);
  if (!(await clientBelongsToUser(clientId, userId))) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const { platform, sentiment, limit = "20", offset = "0" } = req.query as {
    platform?: string;
    sentiment?: string;
    limit?: string;
    offset?: string;
  };

  const conditions = [eq(socialMentionsTable.clientId, clientId)];
  if (platform) conditions.push(eq(socialMentionsTable.platform, platform as typeof socialMentionsTable.platform._.data));
  if (sentiment) conditions.push(eq(socialMentionsTable.sentiment, sentiment as "positive" | "neutral" | "negative"));

  const mentions = await db
    .select()
    .from(socialMentionsTable)
    .where(and(...conditions))
    .orderBy(desc(socialMentionsTable.publishedAt))
    .limit(parseInt(limit))
    .offset(parseInt(offset));

  res.json(mentions);
});

router.post("/social-mentions", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const body = CreateSocialMentionBody.parse(req.body);
  if (!(await clientBelongsToUser(body.clientId, userId))) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const [mention] = await db.insert(socialMentionsTable).values(body).returning();
  res.status(201).json(mention);
});

router.delete("/social-mentions/:socialMentionId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const socialMentionId = parseInt(req.params.socialMentionId);
  const [existing] = await db
    .select({ clientId: socialMentionsTable.clientId })
    .from(socialMentionsTable)
    .where(eq(socialMentionsTable.id, socialMentionId));

  if (!existing) { res.status(404).json({ error: "Not found" }); return; }
  if (!(await clientBelongsToUser(existing.clientId, userId))) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  await db.delete(socialMentionsTable).where(eq(socialMentionsTable.id, socialMentionId));
  res.status(204).send();
});

export default router;
