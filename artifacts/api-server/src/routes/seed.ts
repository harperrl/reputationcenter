import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { db, clientsTable, trackersTable, mentionsTable, reviewsTable, socialMentionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

function subDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() - days);
  return d;
}

const router: IRouter = Router();

router.post("/seed-demo", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const existing = await db.select().from(clientsTable).where(eq(clientsTable.userId, userId)).limit(1);
  if (existing.length > 0) {
    res.status(200).json({ message: "Demo data already exists", skipped: true }); return;
  }

  const now = new Date();

  const [techClient] = await db.insert(clientsTable).values({
    userId,
    name: "Horizon AI",
    industry: "Technology",
    website: "https://horizonai.example.com",
  }).returning();

  const [retailClient] = await db.insert(clientsTable).values({
    userId,
    name: "Bloom Organics",
    industry: "Retail",
    website: "https://bloomorganics.example.com",
  }).returning();

  await db.insert(trackersTable).values([
    { clientId: techClient.id, term: "Horizon AI", type: "brand", isActive: true },
    { clientId: techClient.id, term: "AI assistant", type: "keyword", isActive: true },
    { clientId: techClient.id, term: "machine learning platform", type: "phrase", isActive: true },
    { clientId: techClient.id, term: "HorizonGPT", type: "product", isActive: true },
    { clientId: retailClient.id, term: "Bloom Organics", type: "brand", isActive: true },
    { clientId: retailClient.id, term: "organic skincare", type: "keyword", isActive: true },
    { clientId: retailClient.id, term: "sustainable beauty", type: "phrase", isActive: true },
  ]);

  await db.insert(mentionsTable).values([
    { clientId: techClient.id, title: "Horizon AI Raises $120M Series C to Expand Enterprise AI Platform", url: "https://techcrunch.com/horizon-ai-series-c", source: "TechCrunch", sentiment: "positive", excerpt: "Horizon AI announced a $120M Series C round led by Sequoia Capital, signaling strong investor confidence in enterprise AI.", publishedAt: subDays(now, 1) },
    { clientId: techClient.id, title: "Why Every Enterprise Needs an AI Strategy in 2025", url: "https://forbes.com/enterprise-ai-2025", source: "Forbes", sentiment: "positive", excerpt: "Companies like Horizon AI are leading the charge with scalable machine learning infrastructure.", publishedAt: subDays(now, 3) },
    { clientId: techClient.id, title: "AI Startups Face Regulatory Pressure Over Data Privacy", url: "https://wired.com/ai-privacy-regulation", source: "Wired", sentiment: "negative", excerpt: "Several AI companies including Horizon AI have been cited for opaque data usage policies.", publishedAt: subDays(now, 5) },
    { clientId: techClient.id, title: "Top 10 AI Tools Reshaping Modern Business", url: "https://inc.com/top-ai-tools", source: "Inc Magazine", sentiment: "positive", excerpt: "Horizon AI's HorizonGPT platform landed at number 3 on our annual list of transformative enterprise tools.", publishedAt: subDays(now, 7) },
    { clientId: techClient.id, title: "Q3 Earnings: Tech Sector Shows Resilience", url: "https://reuters.com/q3-tech-earnings", source: "Reuters", sentiment: "neutral", excerpt: "AI companies including Horizon AI maintained steady growth amidst macroeconomic headwinds.", publishedAt: subDays(now, 10) },
    { clientId: techClient.id, title: "Horizon AI Partners With Three Major Healthcare Systems", url: "https://healthtech.com/horizon-healthcare", source: "HealthTech Today", sentiment: "positive", excerpt: "Horizon AI announced landmark agreements with Mayo Clinic, Johns Hopkins, and UCSF.", publishedAt: subDays(now, 12) },
    { clientId: retailClient.id, title: "Bloom Organics Wins Best Sustainable Brand at Green Awards 2025", url: "https://sustainability.com/green-awards", source: "Sustainability Magazine", sentiment: "positive", excerpt: "Bloom Organics was recognized for its zero-waste packaging and carbon-neutral supply chain.", publishedAt: subDays(now, 2) },
    { clientId: retailClient.id, title: "Clean Beauty Brands to Watch This Year", url: "https://allure.com/clean-beauty-2025", source: "Allure", sentiment: "positive", excerpt: "Bloom Organics' new resveratrol serum line has become a cult favorite among beauty editors.", publishedAt: subDays(now, 6) },
    { clientId: retailClient.id, title: "Organic Skincare Market Set to Double by 2028", url: "https://beautyindustry.com/market-report", source: "Beauty Industry Report", sentiment: "positive", excerpt: "Brands like Bloom Organics are at the forefront of a massive shift toward natural ingredients.", publishedAt: subDays(now, 8) },
    { clientId: retailClient.id, title: "Supply Chain Issues Continue to Plague Indie Beauty Brands", url: "https://fashionweek.com/supply-chain", source: "Fashion Week Daily", sentiment: "negative", excerpt: "Smaller brands like Bloom Organics reported delays of up to 6 weeks on key ingredients.", publishedAt: subDays(now, 15) },
  ]);

  await db.insert(reviewsTable).values([
    { clientId: techClient.id, platform: "G2", rating: 5, author: "Sarah K.", content: "HorizonGPT completely transformed how our team handles data analysis. The API is clean, fast, and the support team is outstanding.", sentiment: "positive", publishedAt: subDays(now, 2) },
    { clientId: techClient.id, platform: "Capterra", rating: 4, author: "James M.", content: "Great product overall. Onboarding took some time but once set up the automation workflows are very powerful.", sentiment: "positive", publishedAt: subDays(now, 5) },
    { clientId: techClient.id, platform: "G2", rating: 3, author: "Anonymous", content: "The product is good but pricing is on the higher end for small teams. Would benefit from a better starter plan.", sentiment: "neutral", publishedAt: subDays(now, 9) },
    { clientId: techClient.id, platform: "Trustpilot", rating: 2, author: "Mike T.", content: "Customer support took 3 days to respond to a critical issue. The product itself works but the service needs improvement.", sentiment: "negative", publishedAt: subDays(now, 12) },
    { clientId: retailClient.id, platform: "Google", rating: 5, author: "Emma L.", content: "I've tried everything and Bloom Organics is the only brand that hasn't caused a reaction. My skin has never looked better!", sentiment: "positive", publishedAt: subDays(now, 1) },
    { clientId: retailClient.id, platform: "Yelp", rating: 5, author: "Priya S.", content: "Absolutely love the new vitamin C serum. Packaging is beautiful and sustainable. Will definitely reorder.", sentiment: "positive", publishedAt: subDays(now, 4) },
    { clientId: retailClient.id, platform: "Google", rating: 4, author: "Nicole R.", content: "Quality products but shipping took 2 weeks. The products themselves are worth the wait though.", sentiment: "positive", publishedAt: subDays(now, 7) },
    { clientId: retailClient.id, platform: "Amazon", rating: 1, author: "DisappointedCustomer", content: "Received a leaky bottle. Took forever to get a replacement. Very disappointing for the price point.", sentiment: "negative", publishedAt: subDays(now, 11) },
  ]);

  await db.insert(socialMentionsTable).values([
    { clientId: techClient.id, platform: "twitter", username: "airesearcher42", content: "Just demoed @HorizonAI at the summit and I'm genuinely impressed. The inference speed is 3x faster than competitors. This is the future of enterprise AI 🔥", sentiment: "positive", engagement: 2847, publishedAt: subDays(now, 1) },
    { clientId: techClient.id, platform: "linkedin", username: "sarahchen_cto", content: "We've been running Horizon AI in production for 6 months. Cost savings of 40% vs our previous stack. Happy to share our learnings.", sentiment: "positive", engagement: 1203, publishedAt: subDays(now, 3) },
    { clientId: techClient.id, platform: "twitter", username: "techskeptic99", content: "Another AI company raising huge rounds while nobody asks about profitability. When does the music stop? $HorizonAI", sentiment: "negative", engagement: 892, publishedAt: subDays(now, 4) },
    { clientId: techClient.id, platform: "reddit", username: "ml_engineer_bay", content: "Been using Horizon AI's API for 2 months. Documentation is excellent, uptime has been 99.9%, and the model quality is legit. Highly recommend.", sentiment: "positive", engagement: 654, publishedAt: subDays(now, 6) },
    { clientId: techClient.id, platform: "twitter", username: "enterprisetech", content: "Horizon AI just announced their healthcare expansion. This is huge — clinical AI has been missing a proper infrastructure layer.", sentiment: "positive", engagement: 1876, publishedAt: subDays(now, 12) },
    { clientId: retailClient.id, platform: "instagram", username: "glowupwithgrace", content: "My 30-day skin transformation using @BloomOrganics. Honestly didn't believe the hype but wow 😍 The resveratrol serum is everything. #cleanskincare #bloomorganics", sentiment: "positive", engagement: 14203, publishedAt: subDays(now, 2) },
    { clientId: retailClient.id, platform: "tiktok", username: "skincarescience_", content: "Breaking down why Bloom Organics' ingredient list actually makes scientific sense — unlike most 'clean' brands that are just marketing fluff. Part 1 👇", sentiment: "positive", engagement: 89432, publishedAt: subDays(now, 5) },
    { clientId: retailClient.id, platform: "twitter", username: "beautycritique", content: "Ordered from @BloomOrganics 3 weeks ago and still no shipping confirmation. Their DMs are also unresponsive. Not the standard I expected.", sentiment: "negative", engagement: 342, publishedAt: subDays(now, 8) },
    { clientId: retailClient.id, platform: "reddit", username: "zerowasteliving", content: "PSA: Bloom Organics just switched all packaging to 100% recycled materials. First major beauty brand I've seen actually do this, not just promise it.", sentiment: "positive", engagement: 4521, publishedAt: subDays(now, 10) },
  ]);

  res.status(201).json({ message: "Demo data created successfully", clientsCreated: 2 });
});

export default router;
