import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { db, clientsTable, mentionsTable, reviewsTable, socialMentionsTable } from "@workspace/db";
import { eq, and, gte, count, avg, desc, sql } from "drizzle-orm";

const router: IRouter = Router();

async function clientBelongsToUser(clientId: number, userId: string): Promise<boolean> {
  const [client] = await db
    .select({ id: clientsTable.id })
    .from(clientsTable)
    .where(and(eq(clientsTable.id, clientId), eq(clientsTable.userId, userId)));
  return !!client;
}

function daysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

router.get("/clients/:clientId/summary", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const clientId = parseInt(req.params.clientId);
  if (!(await clientBelongsToUser(clientId, userId))) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const days = parseInt((req.query.days as string) || "30");
  const since = daysAgo(days);
  const prevSince = daysAgo(days * 2);

  const [mentionStats] = await db
    .select({
      total: count(),
      positive: sql<number>`count(*) filter (where ${mentionsTable.sentiment} = 'positive')`.mapWith(Number),
      neutral: sql<number>`count(*) filter (where ${mentionsTable.sentiment} = 'neutral')`.mapWith(Number),
      negative: sql<number>`count(*) filter (where ${mentionsTable.sentiment} = 'negative')`.mapWith(Number),
    })
    .from(mentionsTable)
    .where(and(eq(mentionsTable.clientId, clientId), gte(mentionsTable.publishedAt, since)));

  const [prevMentionStats] = await db
    .select({ total: count() })
    .from(mentionsTable)
    .where(
      and(
        eq(mentionsTable.clientId, clientId),
        gte(mentionsTable.publishedAt, prevSince),
        sql`${mentionsTable.publishedAt} < ${since}`
      )
    );

  const [reviewStats] = await db
    .select({
      total: count(),
      avgRating: avg(reviewsTable.rating),
    })
    .from(reviewsTable)
    .where(and(eq(reviewsTable.clientId, clientId), gte(reviewsTable.publishedAt, since)));

  const [prevReviewStats] = await db
    .select({ total: count() })
    .from(reviewsTable)
    .where(
      and(
        eq(reviewsTable.clientId, clientId),
        gte(reviewsTable.publishedAt, prevSince),
        sql`${reviewsTable.publishedAt} < ${since}`
      )
    );

  const [socialStats] = await db
    .select({ total: count() })
    .from(socialMentionsTable)
    .where(and(eq(socialMentionsTable.clientId, clientId), gte(socialMentionsTable.publishedAt, since)));

  const activeTrackers = await db
    .select({ id: sql<number>`id` })
    .from(
      sql`(SELECT id FROM trackers WHERE client_id = ${clientId} AND is_active = true) as t`
    );

  const totalMentions = Number(mentionStats.total);
  const positiveMentions = Number(mentionStats.positive);
  const negativeMentions = Number(mentionStats.negative);
  const neutralMentions = Number(mentionStats.neutral);
  const prevMentions = Number(prevMentionStats.total);
  const totalReviews = Number(reviewStats.total);
  const prevReviews = Number(prevReviewStats.total);
  const totalSocial = Number(socialStats.total);

  const sentimentScore =
    totalMentions > 0
      ? ((positiveMentions - negativeMentions) / totalMentions) * 100
      : 0;

  const mentionsTrend =
    prevMentions > 0 ? ((totalMentions - prevMentions) / prevMentions) * 100 : 0;
  const reviewsTrend =
    prevReviews > 0 ? ((totalReviews - prevReviews) / prevReviews) * 100 : 0;

  res.json({
    clientId,
    totalMentions,
    positiveMentions,
    neutralMentions,
    negativeMentions,
    averageReviewRating: reviewStats.avgRating ? parseFloat(reviewStats.avgRating) : null,
    totalReviews,
    totalSocialMentions: totalSocial,
    sentimentScore: Math.round(sentimentScore * 10) / 10,
    activeTrackers: activeTrackers.length,
    mentionsTrend: Math.round(mentionsTrend * 10) / 10,
    reviewsTrend: Math.round(reviewsTrend * 10) / 10,
  });
});

router.get("/clients/:clientId/sentiment-trend", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const clientId = parseInt(req.params.clientId);
  if (!(await clientBelongsToUser(clientId, userId))) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const days = parseInt((req.query.days as string) || "30");
  const since = daysAgo(days);

  const rows = await db
    .select({
      date: sql<string>`date_trunc('day', ${mentionsTable.publishedAt})::date::text`,
      positive: sql<number>`count(*) filter (where ${mentionsTable.sentiment} = 'positive')`.mapWith(Number),
      neutral: sql<number>`count(*) filter (where ${mentionsTable.sentiment} = 'neutral')`.mapWith(Number),
      negative: sql<number>`count(*) filter (where ${mentionsTable.sentiment} = 'negative')`.mapWith(Number),
      total: count(),
    })
    .from(mentionsTable)
    .where(and(eq(mentionsTable.clientId, clientId), gte(mentionsTable.publishedAt, since)))
    .groupBy(sql`date_trunc('day', ${mentionsTable.publishedAt})`)
    .orderBy(sql`date_trunc('day', ${mentionsTable.publishedAt})`);

  res.json(rows.map((r) => ({
    date: r.date,
    positive: Number(r.positive),
    neutral: Number(r.neutral),
    negative: Number(r.negative),
    total: Number(r.total),
  })));
});

router.get("/clients/:clientId/top-sources", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const clientId = parseInt(req.params.clientId);
  if (!(await clientBelongsToUser(clientId, userId))) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const limit = parseInt((req.query.limit as string) || "10");

  const rows = await db
    .select({
      source: mentionsTable.source,
      count: count(),
      positiveCount: sql<number>`count(*) filter (where ${mentionsTable.sentiment} = 'positive')`.mapWith(Number),
      negativeCount: sql<number>`count(*) filter (where ${mentionsTable.sentiment} = 'negative')`.mapWith(Number),
      neutralCount: sql<number>`count(*) filter (where ${mentionsTable.sentiment} = 'neutral')`.mapWith(Number),
    })
    .from(mentionsTable)
    .where(eq(mentionsTable.clientId, clientId))
    .groupBy(mentionsTable.source)
    .orderBy(desc(count()))
    .limit(limit);

  res.json(rows.map((r) => ({
    source: r.source,
    count: Number(r.count),
    positiveCount: Number(r.positiveCount),
    negativeCount: Number(r.negativeCount),
    neutralCount: Number(r.neutralCount),
  })));
});

router.get("/clients/:clientId/recent-activity", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const clientId = parseInt(req.params.clientId);
  if (!(await clientBelongsToUser(clientId, userId))) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const limit = parseInt((req.query.limit as string) || "15");

  const mentions = await db
    .select({
      id: mentionsTable.id,
      type: sql<string>`'mention'`,
      sentiment: mentionsTable.sentiment,
      title: mentionsTable.title,
      source: mentionsTable.source,
      url: mentionsTable.url,
      publishedAt: mentionsTable.publishedAt,
    })
    .from(mentionsTable)
    .where(eq(mentionsTable.clientId, clientId))
    .orderBy(desc(mentionsTable.publishedAt))
    .limit(limit);

  const reviews = await db
    .select({
      id: reviewsTable.id,
      type: sql<string>`'review'`,
      sentiment: reviewsTable.sentiment,
      title: sql<string>`${reviewsTable.platform} || ' review by ' || coalesce(${reviewsTable.author}, 'Anonymous')`,
      source: reviewsTable.platform,
      url: reviewsTable.url,
      publishedAt: reviewsTable.publishedAt,
    })
    .from(reviewsTable)
    .where(eq(reviewsTable.clientId, clientId))
    .orderBy(desc(reviewsTable.publishedAt))
    .limit(limit);

  const social = await db
    .select({
      id: socialMentionsTable.id,
      type: sql<string>`'social'`,
      sentiment: socialMentionsTable.sentiment,
      title: sql<string>`'@' || ${socialMentionsTable.username} || ' on ' || ${socialMentionsTable.platform}`,
      source: socialMentionsTable.platform,
      url: socialMentionsTable.url,
      publishedAt: socialMentionsTable.publishedAt,
    })
    .from(socialMentionsTable)
    .where(eq(socialMentionsTable.clientId, clientId))
    .orderBy(desc(socialMentionsTable.publishedAt))
    .limit(limit);

  const all = [...mentions, ...reviews, ...social]
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
    .slice(0, limit);

  res.json(all);
});

router.get("/dashboard/overview", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const clients = await db
    .select()
    .from(clientsTable)
    .where(eq(clientsTable.userId, userId));

  const since = daysAgo(30);

  const [mentionStats] = await db
    .select({
      total: count(),
      positive: sql<number>`count(*) filter (where ${mentionsTable.sentiment} = 'positive')`.mapWith(Number),
      negative: sql<number>`count(*) filter (where ${mentionsTable.sentiment} = 'negative')`.mapWith(Number),
    })
    .from(mentionsTable)
    .where(
      and(
        sql`${mentionsTable.clientId} IN (SELECT id FROM clients WHERE user_id = ${userId})`,
        gte(mentionsTable.publishedAt, since)
      )
    );

  const [reviewStats] = await db
    .select({ total: count() })
    .from(reviewsTable)
    .where(
      and(
        sql`${reviewsTable.clientId} IN (SELECT id FROM clients WHERE user_id = ${userId})`,
        gte(reviewsTable.publishedAt, since)
      )
    );

  const [socialStats] = await db
    .select({ total: count() })
    .from(socialMentionsTable)
    .where(
      and(
        sql`${socialMentionsTable.clientId} IN (SELECT id FROM clients WHERE user_id = ${userId})`,
        gte(socialMentionsTable.publishedAt, since)
      )
    );

  const totalMentions = Number(mentionStats.total);
  const positiveMentions = Number(mentionStats.positive);
  const negativeMentions = Number(mentionStats.negative);
  const overallSentimentScore =
    totalMentions > 0
      ? Math.round(((positiveMentions - negativeMentions) / totalMentions) * 1000) / 10
      : 0;

  const clientBreakdown = await Promise.all(
    clients.map(async (client) => {
      const [ms] = await db
        .select({
          total: count(),
          positive: sql<number>`count(*) filter (where ${mentionsTable.sentiment} = 'positive')`.mapWith(Number),
          negative: sql<number>`count(*) filter (where ${mentionsTable.sentiment} = 'negative')`.mapWith(Number),
        })
        .from(mentionsTable)
        .where(and(eq(mentionsTable.clientId, client.id), gte(mentionsTable.publishedAt, since)));

      const [rs] = await db
        .select({ avgRating: avg(reviewsTable.rating) })
        .from(reviewsTable)
        .where(eq(reviewsTable.clientId, client.id));

      const mTotal = Number(ms.total);
      const mPos = Number(ms.positive);
      const mNeg = Number(ms.negative);
      const clientSentiment =
        mTotal > 0 ? Math.round(((mPos - mNeg) / mTotal) * 1000) / 10 : 0;

      return {
        clientId: client.id,
        clientName: client.name,
        mentionCount: mTotal,
        sentimentScore: clientSentiment,
        averageRating: rs.avgRating ? parseFloat(rs.avgRating) : null,
      };
    })
  );

  res.json({
    totalClients: clients.length,
    totalMentionsThisMonth: Number(mentionStats.total),
    totalReviewsThisMonth: Number(reviewStats.total),
    totalSocialThisMonth: Number(socialStats.total),
    overallSentimentScore,
    clientBreakdown,
  });
});

export default router;
