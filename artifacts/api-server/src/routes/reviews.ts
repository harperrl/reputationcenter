import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { db, reviewsTable, clientsTable } from "@workspace/db";
import { eq, and, gte, desc } from "drizzle-orm";
import { CreateReviewBody } from "@workspace/api-zod";

const router: IRouter = Router();

async function clientBelongsToUser(clientId: number, userId: string): Promise<boolean> {
  const [client] = await db
    .select({ id: clientsTable.id })
    .from(clientsTable)
    .where(and(eq(clientsTable.id, clientId), eq(clientsTable.userId, userId)));
  return !!client;
}

router.get("/clients/:clientId/reviews", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const clientId = parseInt(req.params.clientId);
  if (!(await clientBelongsToUser(clientId, userId))) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const { platform, minRating, limit = "20", offset = "0" } = req.query as {
    platform?: string;
    minRating?: string;
    limit?: string;
    offset?: string;
  };

  const conditions = [eq(reviewsTable.clientId, clientId)];
  if (platform) conditions.push(eq(reviewsTable.platform, platform));
  if (minRating) conditions.push(gte(reviewsTable.rating, parseInt(minRating)));

  const reviews = await db
    .select()
    .from(reviewsTable)
    .where(and(...conditions))
    .orderBy(desc(reviewsTable.publishedAt))
    .limit(parseInt(limit))
    .offset(parseInt(offset));

  res.json(reviews);
});

router.post("/reviews", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const body = CreateReviewBody.parse(req.body);
  if (!(await clientBelongsToUser(body.clientId, userId))) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const [review] = await db.insert(reviewsTable).values(body).returning();
  res.status(201).json(review);
});

router.delete("/reviews/:reviewId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const reviewId = parseInt(req.params.reviewId);
  const [existing] = await db
    .select({ clientId: reviewsTable.clientId })
    .from(reviewsTable)
    .where(eq(reviewsTable.id, reviewId));

  if (!existing) { res.status(404).json({ error: "Not found" }); return; }
  if (!(await clientBelongsToUser(existing.clientId, userId))) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  await db.delete(reviewsTable).where(eq(reviewsTable.id, reviewId));
  res.status(204).send();
});

export default router;
