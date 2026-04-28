import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { db, clientsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { CreateClientBody, UpdateClientBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/clients", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const clients = await db
    .select()
    .from(clientsTable)
    .where(eq(clientsTable.userId, userId))
    .orderBy(clientsTable.createdAt);

  res.json(clients);
});

router.post("/clients", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const body = CreateClientBody.parse(req.body);
  const [client] = await db
    .insert(clientsTable)
    .values({ ...body, userId })
    .returning();

  res.status(201).json(client);
});

router.get("/clients/:clientId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const clientId = parseInt(req.params.clientId);
  const [client] = await db
    .select()
    .from(clientsTable)
    .where(and(eq(clientsTable.id, clientId), eq(clientsTable.userId, userId)));

  if (!client) { res.status(404).json({ error: "Not found" }); return; }
  res.json(client);
});

router.put("/clients/:clientId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const clientId = parseInt(req.params.clientId);
  const body = UpdateClientBody.parse(req.body);

  const [client] = await db
    .update(clientsTable)
    .set(body)
    .where(and(eq(clientsTable.id, clientId), eq(clientsTable.userId, userId)))
    .returning();

  if (!client) { res.status(404).json({ error: "Not found" }); return; }
  res.json(client);
});

router.delete("/clients/:clientId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const clientId = parseInt(req.params.clientId);
  await db
    .delete(clientsTable)
    .where(and(eq(clientsTable.id, clientId), eq(clientsTable.userId, userId)));

  res.status(204).send();
});

export default router;
