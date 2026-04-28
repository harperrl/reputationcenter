import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { db, trackersTable, clientsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { CreateTrackerBody, UpdateTrackerBody } from "@workspace/api-zod";

const router: IRouter = Router();

async function clientBelongsToUser(clientId: number, userId: string): Promise<boolean> {
  const [client] = await db
    .select({ id: clientsTable.id })
    .from(clientsTable)
    .where(and(eq(clientsTable.id, clientId), eq(clientsTable.userId, userId)));
  return !!client;
}

router.get("/clients/:clientId/trackers", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const clientId = parseInt(req.params.clientId);
  if (!(await clientBelongsToUser(clientId, userId))) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const trackers = await db
    .select()
    .from(trackersTable)
    .where(eq(trackersTable.clientId, clientId))
    .orderBy(trackersTable.createdAt);

  res.json(trackers);
});

router.post("/clients/:clientId/trackers", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const clientId = parseInt(req.params.clientId);
  if (!(await clientBelongsToUser(clientId, userId))) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const body = CreateTrackerBody.parse(req.body);
  const [tracker] = await db
    .insert(trackersTable)
    .values({ ...body, clientId })
    .returning();

  res.status(201).json(tracker);
});

router.put("/trackers/:trackerId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const trackerId = parseInt(req.params.trackerId);
  const [existing] = await db
    .select({ clientId: trackersTable.clientId })
    .from(trackersTable)
    .where(eq(trackersTable.id, trackerId));

  if (!existing) { res.status(404).json({ error: "Not found" }); return; }
  if (!(await clientBelongsToUser(existing.clientId, userId))) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const body = UpdateTrackerBody.parse(req.body);
  const [tracker] = await db
    .update(trackersTable)
    .set(body)
    .where(eq(trackersTable.id, trackerId))
    .returning();

  res.json(tracker);
});

router.delete("/trackers/:trackerId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const trackerId = parseInt(req.params.trackerId);
  const [existing] = await db
    .select({ clientId: trackersTable.clientId })
    .from(trackersTable)
    .where(eq(trackersTable.id, trackerId));

  if (!existing) { res.status(404).json({ error: "Not found" }); return; }
  if (!(await clientBelongsToUser(existing.clientId, userId))) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  await db.delete(trackersTable).where(eq(trackersTable.id, trackerId));
  res.status(204).send();
});

export default router;
