import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { db, mentionsTable, clientsTable, trackersTable } from "@workspace/db";
import { eq, and, ilike, desc } from "drizzle-orm";
import { CreateMentionBody } from "@workspace/api-zod";

const router: IRouter = Router();

async function clientBelongsToUser(clientId: number, userId: string): Promise<boolean> {
  const [client] = await db
    .select({ id: clientsTable.id })
    .from(clientsTable)
    .where(and(eq(clientsTable.id, clientId), eq(clientsTable.userId, userId)));
  return !!client;
}

router.get("/clients/:clientId/mentions", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const clientId = parseInt(req.params.clientId);
  if (!(await clientBelongsToUser(clientId, userId))) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const { sentiment, search, trackerType, limit = "50", offset = "0" } = req.query as {
    sentiment?: string;
    search?: string;
    trackerType?: string;
    limit?: string;
    offset?: string;
  };

  if (trackerType) {
    const mentions = await db
      .select({ mention: mentionsTable })
      .from(mentionsTable)
      .innerJoin(trackersTable, eq(mentionsTable.trackerId, trackersTable.id))
      .where(
        and(
          eq(mentionsTable.clientId, clientId),
          eq(trackersTable.type, trackerType as typeof trackersTable.type._.data),
          sentiment ? eq(mentionsTable.sentiment, sentiment as "positive" | "neutral" | "negative") : undefined,
          search ? ilike(mentionsTable.title, `%${search}%`) : undefined,
        )
      )
      .orderBy(desc(mentionsTable.publishedAt))
      .limit(parseInt(limit))
      .offset(parseInt(offset));

    res.json(mentions.map((r) => r.mention));
    return;
  }

  const conditions = [eq(mentionsTable.clientId, clientId)];
  if (sentiment) {
    conditions.push(eq(mentionsTable.sentiment, sentiment as "positive" | "neutral" | "negative"));
  }
  if (search) {
    conditions.push(ilike(mentionsTable.title, `%${search}%`));
  }

  const mentions = await db
    .select()
    .from(mentionsTable)
    .where(and(...conditions))
    .orderBy(desc(mentionsTable.publishedAt))
    .limit(parseInt(limit))
    .offset(parseInt(offset));

  res.json(mentions);
});

router.post("/mentions", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const body = CreateMentionBody.parse(req.body);
  if (!(await clientBelongsToUser(body.clientId, userId))) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const [mention] = await db.insert(mentionsTable).values(body).returning();
  res.status(201).json(mention);
});

router.delete("/mentions/:mentionId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const mentionId = parseInt(req.params.mentionId);
  const [existing] = await db
    .select({ clientId: mentionsTable.clientId })
    .from(mentionsTable)
    .where(eq(mentionsTable.id, mentionId));

  if (!existing) { res.status(404).json({ error: "Not found" }); return; }
  if (!(await clientBelongsToUser(existing.clientId, userId))) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  await db.delete(mentionsTable).where(eq(mentionsTable.id, mentionId));
  res.status(204).send();
});

export default router;
