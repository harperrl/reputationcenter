import { useState } from "react";
import { useParams, Link } from "wouter";
import {
  useGetClient, getGetClientQueryKey,
  useGetClientSummary, getGetClientSummaryQueryKey,
  useGetSentimentTrend, getGetSentimentTrendQueryKey,
  useGetTopSources, getGetTopSourcesQueryKey,
  useGetRecentActivity, getGetRecentActivityQueryKey,
  useListMentions, getListMentionsQueryKey,
  useCreateMention, useDeleteMention,
  useListReviews, getListReviewsQueryKey,
  useCreateReview, useDeleteReview,
  useListSocialMentions, getListSocialMentionsQueryKey,
  useCreateSocialMention, useDeleteSocialMention,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Cell, Legend } from "recharts";
import {
  ArrowLeft, ArrowUpRight, BarChart3, ExternalLink, MessageSquare,
  Plus, Star, Tags, Trash2, TrendingDown, TrendingUp
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

function SentimentBadge({ sentiment }: { sentiment: string }) {
  if (sentiment === "positive") return <Badge className="bg-green-100 text-green-800 border-green-200 text-xs">Positive</Badge>;
  if (sentiment === "negative") return <Badge className="bg-red-100 text-red-800 border-red-200 text-xs">Negative</Badge>;
  return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200 text-xs">Neutral</Badge>;
}

function StatCard({ title, value, subtitle, trend, icon: Icon }: {
  title: string; value: string | number; subtitle?: string; trend?: number; icon?: any
}) {
  return (
    <Card>
      <CardContent className="pt-5 pb-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{title}</p>
            <p className="text-2xl font-bold mt-1">{value}</p>
            {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
          </div>
          {trend != null && (
            <div className={`flex items-center gap-0.5 text-xs font-semibold mt-1 ${trend >= 0 ? "text-green-600" : "text-red-500"}`}>
              {trend >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
              {Math.abs(trend).toFixed(1)}%
            </div>
          )}
          {Icon && !trend && (
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
              <Icon className="w-4 h-4" />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function AddMentionDialog({ clientId }: { clientId: number }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<{ title: string; url: string; source: string; excerpt: string; sentiment: "positive" | "neutral" | "negative"; publishedAt: string }>({ title: "", url: "", source: "", excerpt: "", sentiment: "neutral", publishedAt: "" });
  const qc = useQueryClient();
  const { toast } = useToast();
  const createMention = useCreateMention({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListMentionsQueryKey(clientId) });
        qc.invalidateQueries({ queryKey: getGetClientSummaryQueryKey(clientId) });
        qc.invalidateQueries({ queryKey: getGetRecentActivityQueryKey(clientId) });
        setOpen(false);
        setForm({ title: "", url: "", source: "", excerpt: "", sentiment: "neutral", publishedAt: "" });
        toast({ title: "Mention added" });
      },
      onError: () => toast({ title: "Error", description: "Failed to add mention.", variant: "destructive" }),
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5"><Plus className="w-3.5 h-3.5" /> Add Mention</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Add Media Mention</DialogTitle></DialogHeader>
        <div className="space-y-3 pt-1">
          <div className="space-y-1"><Label>Title *</Label><Input placeholder="Article headline" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
          <div className="space-y-1"><Label>URL *</Label><Input placeholder="https://..." value={form.url} onChange={e => setForm(f => ({ ...f, url: e.target.value }))} /></div>
          <div className="space-y-1"><Label>Source *</Label><Input placeholder="TechCrunch, Forbes..." value={form.source} onChange={e => setForm(f => ({ ...f, source: e.target.value }))} /></div>
          <div className="space-y-1"><Label>Excerpt</Label><Textarea placeholder="Brief excerpt..." value={form.excerpt} onChange={e => setForm(f => ({ ...f, excerpt: e.target.value }))} rows={2} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Sentiment *</Label>
              <select className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" value={form.sentiment} onChange={e => setForm(f => ({ ...f, sentiment: e.target.value as "positive" | "neutral" | "negative" }))}>
                <option value="positive">Positive</option>
                <option value="neutral">Neutral</option>
                <option value="negative">Negative</option>
              </select>
            </div>
            <div className="space-y-1"><Label>Published At *</Label><Input type="datetime-local" value={form.publishedAt} onChange={e => setForm(f => ({ ...f, publishedAt: e.target.value }))} /></div>
          </div>
          <Button className="w-full" disabled={!form.title || !form.url || !form.source || !form.publishedAt || createMention.isPending}
            onClick={() => createMention.mutate({ data: { clientId, title: form.title, url: form.url, source: form.source, excerpt: form.excerpt || null, sentiment: form.sentiment, publishedAt: new Date(form.publishedAt).toISOString() } })}>
            {createMention.isPending ? "Adding..." : "Add Mention"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AddReviewDialog({ clientId }: { clientId: number }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<{ platform: string; rating: string; author: string; content: string; sentiment: "positive" | "neutral" | "negative"; url: string; publishedAt: string }>({ platform: "", rating: "5", author: "", content: "", sentiment: "positive", url: "", publishedAt: "" });
  const qc = useQueryClient();
  const { toast } = useToast();
  const createReview = useCreateReview({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListReviewsQueryKey(clientId) });
        qc.invalidateQueries({ queryKey: getGetClientSummaryQueryKey(clientId) });
        setOpen(false);
        setForm({ platform: "", rating: "5", author: "", content: "", sentiment: "positive", url: "", publishedAt: "" });
        toast({ title: "Review added" });
      },
      onError: () => toast({ title: "Error", variant: "destructive" }),
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5"><Plus className="w-3.5 h-3.5" /> Add Review</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Add Review</DialogTitle></DialogHeader>
        <div className="space-y-3 pt-1">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label>Platform *</Label><Input placeholder="Google, Yelp..." value={form.platform} onChange={e => setForm(f => ({ ...f, platform: e.target.value }))} /></div>
            <div className="space-y-1"><Label>Rating (1-5) *</Label><Input type="number" min="1" max="5" value={form.rating} onChange={e => setForm(f => ({ ...f, rating: e.target.value }))} /></div>
          </div>
          <div className="space-y-1"><Label>Author</Label><Input placeholder="John D." value={form.author} onChange={e => setForm(f => ({ ...f, author: e.target.value }))} /></div>
          <div className="space-y-1"><Label>Review Content *</Label><Textarea placeholder="Review text..." value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} rows={3} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Sentiment *</Label>
              <select className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" value={form.sentiment} onChange={e => setForm(f => ({ ...f, sentiment: e.target.value as "positive" | "neutral" | "negative" }))}>
                <option value="positive">Positive</option>
                <option value="neutral">Neutral</option>
                <option value="negative">Negative</option>
              </select>
            </div>
            <div className="space-y-1"><Label>Published At *</Label><Input type="datetime-local" value={form.publishedAt} onChange={e => setForm(f => ({ ...f, publishedAt: e.target.value }))} /></div>
          </div>
          <Button className="w-full" disabled={!form.platform || !form.content || !form.publishedAt || createReview.isPending}
            onClick={() => createReview.mutate({ data: { clientId, platform: form.platform, rating: parseInt(form.rating), author: form.author || null, content: form.content, sentiment: form.sentiment, url: form.url || null, publishedAt: new Date(form.publishedAt).toISOString() } })}>
            {createReview.isPending ? "Adding..." : "Add Review"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AddSocialDialog({ clientId }: { clientId: number }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<{ platform: "twitter" | "instagram" | "facebook" | "linkedin" | "tiktok" | "youtube" | "reddit" | "other"; username: string; content: string; url: string; sentiment: "positive" | "neutral" | "negative"; engagement: string; publishedAt: string }>({ platform: "twitter", username: "", content: "", url: "", sentiment: "neutral", engagement: "", publishedAt: "" });
  const qc = useQueryClient();
  const { toast } = useToast();
  const createSocial = useCreateSocialMention({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListSocialMentionsQueryKey(clientId) });
        qc.invalidateQueries({ queryKey: getGetClientSummaryQueryKey(clientId) });
        setOpen(false);
        toast({ title: "Social mention added" });
      },
      onError: () => toast({ title: "Error", variant: "destructive" }),
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5"><Plus className="w-3.5 h-3.5" /> Add Social Mention</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Add Social Mention</DialogTitle></DialogHeader>
        <div className="space-y-3 pt-1">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Platform *</Label>
              <select className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" value={form.platform} onChange={e => setForm(f => ({ ...f, platform: e.target.value as typeof form.platform }))}>
                {["twitter", "instagram", "facebook", "linkedin", "tiktok", "youtube", "reddit", "other"].map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
              </select>
            </div>
            <div className="space-y-1"><Label>Username *</Label><Input placeholder="@user" value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} /></div>
          </div>
          <div className="space-y-1"><Label>Content *</Label><Textarea placeholder="Post content..." value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} rows={3} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Sentiment *</Label>
              <select className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" value={form.sentiment} onChange={e => setForm(f => ({ ...f, sentiment: e.target.value as "positive" | "neutral" | "negative" }))}>
                <option value="positive">Positive</option>
                <option value="neutral">Neutral</option>
                <option value="negative">Negative</option>
              </select>
            </div>
            <div className="space-y-1"><Label>Engagement</Label><Input type="number" placeholder="0" value={form.engagement} onChange={e => setForm(f => ({ ...f, engagement: e.target.value }))} /></div>
          </div>
          <div className="space-y-1"><Label>Published At *</Label><Input type="datetime-local" value={form.publishedAt} onChange={e => setForm(f => ({ ...f, publishedAt: e.target.value }))} /></div>
          <Button className="w-full" disabled={!form.username || !form.content || !form.publishedAt || createSocial.isPending}
            onClick={() => createSocial.mutate({ data: { clientId, platform: form.platform, username: form.username, content: form.content, url: form.url || null, sentiment: form.sentiment, engagement: form.engagement ? parseInt(form.engagement) : null, publishedAt: new Date(form.publishedAt).toISOString() } })}>
            {createSocial.isPending ? "Adding..." : "Add Social Mention"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function ClientDetailPage() {
  const params = useParams<{ id: string }>();
  const clientId = parseInt(params.id);
  const qc = useQueryClient();
  const { toast } = useToast();

  const client = useGetClient(clientId, { query: { enabled: !!clientId, queryKey: getGetClientQueryKey(clientId) } });
  const summary = useGetClientSummary(clientId, undefined, { query: { enabled: !!clientId, queryKey: getGetClientSummaryQueryKey(clientId) } });
  const sentimentTrend = useGetSentimentTrend(clientId, undefined, { query: { enabled: !!clientId, queryKey: getGetSentimentTrendQueryKey(clientId) } });
  const topSources = useGetTopSources(clientId, undefined, { query: { enabled: !!clientId, queryKey: getGetTopSourcesQueryKey(clientId) } });
  const recentActivity = useGetRecentActivity(clientId, undefined, { query: { enabled: !!clientId, queryKey: getGetRecentActivityQueryKey(clientId) } });
  const mentions = useListMentions(clientId, undefined, { query: { enabled: !!clientId, queryKey: getListMentionsQueryKey(clientId) } });
  const competitors = useListMentions(clientId, { trackerType: "competitor" }, { query: { enabled: !!clientId, queryKey: [...getListMentionsQueryKey(clientId), "competitor"] } });
  const industryNews = useListMentions(clientId, { trackerType: "industry_news" }, { query: { enabled: !!clientId, queryKey: [...getListMentionsQueryKey(clientId), "industry_news"] } });
  const reviews = useListReviews(clientId, undefined, { query: { enabled: !!clientId, queryKey: getListReviewsQueryKey(clientId) } });
  const socialMentions = useListSocialMentions(clientId, undefined, { query: { enabled: !!clientId, queryKey: getListSocialMentionsQueryKey(clientId) } });

  const deleteMention = useDeleteMention({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: getListMentionsQueryKey(clientId) }); qc.invalidateQueries({ queryKey: getGetClientSummaryQueryKey(clientId) }); toast({ title: "Mention deleted" }); } } });
  const deleteReview = useDeleteReview({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: getListReviewsQueryKey(clientId) }); qc.invalidateQueries({ queryKey: getGetClientSummaryQueryKey(clientId) }); toast({ title: "Review deleted" }); } } });
  const deleteSocial = useDeleteSocialMention({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: getListSocialMentionsQueryKey(clientId) }); qc.invalidateQueries({ queryKey: getGetClientSummaryQueryKey(clientId) }); toast({ title: "Social mention deleted" }); } } });

  if (client.isLoading) {
    return <DashboardLayout><div className="space-y-4"><Skeleton className="h-8 w-64" /><div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24" />)}</div><Skeleton className="h-64" /></div></DashboardLayout>;
  }

  if (!client.data) {
    return <DashboardLayout><div className="text-center py-16"><p className="text-muted-foreground">Client not found.</p><Link href="/clients"><Button variant="outline" className="mt-4">Back to Clients</Button></Link></div></DashboardLayout>;
  }

  const trendData = (sentimentTrend.data ?? []).map(d => ({
    date: d.date ? format(new Date(d.date), "MMM d") : "",
    Positive: d.positive,
    Neutral: d.neutral,
    Negative: d.negative,
  }));

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/clients">
              <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground -ml-2">
                <ArrowLeft className="w-4 h-4" /> Clients
              </Button>
            </Link>
            <div className="w-px h-5 bg-border" />
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-lg">
              {client.data.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-2xl font-bold">{client.data.name}</h1>
              <p className="text-sm text-muted-foreground">{client.data.industry}</p>
            </div>
          </div>
          <Link href={`/clients/${clientId}/trackers`}>
            <Button variant="outline" size="sm" className="gap-1.5 hidden sm:flex">
              <Tags className="w-3.5 h-3.5" /> Manage Trackers
            </Button>
          </Link>
        </div>

        {/* Summary stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <StatCard title="Mentions" value={summary.data?.totalMentions ?? 0} trend={summary.data?.mentionsTrend} />
          <StatCard title="Positive" value={summary.data?.positiveMentions ?? 0} icon={TrendingUp} />
          <StatCard title="Negative" value={summary.data?.negativeMentions ?? 0} icon={TrendingDown} />
          <StatCard title="Reviews" value={summary.data?.totalReviews ?? 0} trend={summary.data?.reviewsTrend} />
          <StatCard
            title="Avg Rating"
            value={summary.data?.averageReviewRating != null ? `${summary.data.averageReviewRating.toFixed(1)} / 5` : "—"}
            icon={Star}
          />
        </div>

        {/* Charts row */}
        <div className="grid lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-2">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold">Sentiment Trend (30 days)</CardTitle>
            </CardHeader>
            <CardContent>
              {trendData.length === 0 ? (
                <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No data yet</div>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={trendData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                    <Tooltip />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                    <Area type="monotone" dataKey="Positive" stackId="1" stroke="#22c55e" fill="#dcfce7" />
                    <Area type="monotone" dataKey="Neutral" stackId="1" stroke="#eab308" fill="#fef9c3" />
                    <Area type="monotone" dataKey="Negative" stackId="1" stroke="#ef4444" fill="#fee2e2" />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold">Top Sources</CardTitle>
            </CardHeader>
            <CardContent>
              {(topSources.data ?? []).length === 0 ? (
                <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No sources yet</div>
              ) : (
                <div className="space-y-2">
                  {(topSources.data ?? []).slice(0, 6).map((s) => (
                    <div key={s.source} className="flex items-center justify-between text-sm">
                      <span className="truncate flex-1 text-sm font-medium">{s.source}</span>
                      <div className="flex items-center gap-2 ml-2 shrink-0">
                        <div className="flex gap-0.5">
                          <span className="text-green-600 font-semibold text-xs">{s.positiveCount}</span>
                          <span className="text-muted-foreground text-xs">/</span>
                          <span className="text-red-500 font-semibold text-xs">{s.negativeCount}</span>
                        </div>
                        <Badge variant="secondary" className="text-xs">{s.count}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Main content tabs */}
        <Tabs defaultValue="activity">
          <TabsList className="mb-2 flex-wrap h-auto gap-1">
            <TabsTrigger value="activity">Recent Activity</TabsTrigger>
            <TabsTrigger value="mentions">Mentions ({mentions.data?.length ?? 0})</TabsTrigger>
            <TabsTrigger value="reviews">Reviews ({reviews.data?.length ?? 0})</TabsTrigger>
            <TabsTrigger value="social">Social ({socialMentions.data?.length ?? 0})</TabsTrigger>
            <TabsTrigger value="competitors">Competitors ({competitors.data?.length ?? 0})</TabsTrigger>
            <TabsTrigger value="industry_news">Industry News ({industryNews.data?.length ?? 0})</TabsTrigger>
          </TabsList>

          <TabsContent value="activity">
            <Card>
              <CardContent className="pt-4">
                {(recentActivity.data ?? []).length === 0 ? (
                  <div className="py-12 text-center text-muted-foreground text-sm">No activity yet. Start by adding mentions, reviews, or social mentions.</div>
                ) : (
                  <div className="divide-y divide-border">
                    {(recentActivity.data ?? []).map(item => (
                      <div key={`${item.type}-${item.id}`} className="flex items-start gap-3 py-3">
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${item.type === "mention" ? "bg-blue-100 text-blue-600" : item.type === "review" ? "bg-yellow-100 text-yellow-600" : "bg-purple-100 text-purple-600"}`}>
                          {item.type === "mention" ? <MessageSquare className="w-3.5 h-3.5" /> : item.type === "review" ? <Star className="w-3.5 h-3.5" /> : <ArrowUpRight className="w-3.5 h-3.5" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-medium truncate">{item.title}</p>
                            <SentimentBadge sentiment={item.sentiment} />
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs text-muted-foreground">{item.source}</span>
                            <span className="text-xs text-muted-foreground">·</span>
                            <span className="text-xs text-muted-foreground">{item.publishedAt ? format(new Date(item.publishedAt), "MMM d, yyyy") : ""}</span>
                            {item.url && (
                              <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline flex items-center gap-0.5">
                                View <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="mentions">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <CardTitle className="text-base font-semibold">Media Mentions</CardTitle>
                <AddMentionDialog clientId={clientId} />
              </CardHeader>
              <CardContent className="pt-0">
                {(mentions.data ?? []).length === 0 ? (
                  <div className="py-12 text-center text-muted-foreground text-sm">No media mentions yet. Click "Add Mention" to get started.</div>
                ) : (
                  <div className="divide-y divide-border">
                    {(mentions.data ?? []).map(m => (
                      <div key={m.id} className="flex items-start gap-3 py-3 group">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-medium">{m.title}</p>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <SentimentBadge sentiment={m.sentiment} />
                              <Button size="icon" variant="ghost" className="w-6 h-6 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
                                onClick={() => deleteMention.mutate({ mentionId: m.id })}>
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                            <Badge variant="outline" className="text-xs">{m.source}</Badge>
                            <span className="text-xs text-muted-foreground">{m.publishedAt ? format(new Date(m.publishedAt), "MMM d, yyyy") : ""}</span>
                            {m.url && <a href={m.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline flex items-center gap-0.5">View article <ExternalLink className="w-2.5 h-2.5" /></a>}
                          </div>
                          {m.excerpt && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{m.excerpt}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reviews">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <CardTitle className="text-base font-semibold">Reviews</CardTitle>
                <AddReviewDialog clientId={clientId} />
              </CardHeader>
              <CardContent className="pt-0">
                {(reviews.data ?? []).length === 0 ? (
                  <div className="py-12 text-center text-muted-foreground text-sm">No reviews yet. Click "Add Review" to track platform reviews.</div>
                ) : (
                  <div className="divide-y divide-border">
                    {(reviews.data ?? []).map(r => (
                      <div key={r.id} className="py-3 group">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{r.platform}</Badge>
                            <div className="flex">
                              {[...Array(5)].map((_, i) => (
                                <Star key={i} className={`w-3.5 h-3.5 ${i < r.rating ? "text-yellow-500 fill-yellow-500" : "text-muted-foreground/30"}`} />
                              ))}
                            </div>
                            {r.author && <span className="text-xs text-muted-foreground">{r.author}</span>}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <SentimentBadge sentiment={r.sentiment} />
                            <Button size="icon" variant="ghost" className="w-6 h-6 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
                              onClick={() => deleteReview.mutate({ reviewId: r.id })}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                        <p className="text-sm mt-1.5 text-foreground/90">{r.content}</p>
                        <p className="text-xs text-muted-foreground mt-1">{r.publishedAt ? format(new Date(r.publishedAt), "MMM d, yyyy") : ""}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="social">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <CardTitle className="text-base font-semibold">Social Mentions</CardTitle>
                <AddSocialDialog clientId={clientId} />
              </CardHeader>
              <CardContent className="pt-0">
                {(socialMentions.data ?? []).length === 0 ? (
                  <div className="py-12 text-center text-muted-foreground text-sm">No social mentions yet. Click "Add Social Mention" to track coverage.</div>
                ) : (
                  <div className="divide-y divide-border">
                    {(socialMentions.data ?? []).map(s => (
                      <div key={s.id} className="py-3 group">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="capitalize">{s.platform}</Badge>
                            <span className="text-sm font-medium">@{s.username}</span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <SentimentBadge sentiment={s.sentiment} />
                            <Button size="icon" variant="ghost" className="w-6 h-6 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
                              onClick={() => deleteSocial.mutate({ socialMentionId: s.id })}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                        <p className="text-sm mt-1.5 text-foreground/90">{s.content}</p>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-xs text-muted-foreground">{s.publishedAt ? format(new Date(s.publishedAt), "MMM d, yyyy") : ""}</span>
                          {s.engagement != null && <span className="text-xs text-muted-foreground">{s.engagement.toLocaleString()} engagements</span>}
                          {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline flex items-center gap-0.5">View post <ExternalLink className="w-2.5 h-2.5" /></a>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="competitors">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <CardTitle className="text-base font-semibold">Competitor Coverage</CardTitle>
                <AddMentionDialog clientId={clientId} />
              </CardHeader>
              <CardContent className="pt-0">
                {(competitors.data ?? []).length === 0 ? (
                  <div className="py-12 text-center text-muted-foreground text-sm space-y-2">
                    <p>No competitor mentions yet.</p>
                    <p className="text-xs">Add a <span className="font-medium text-foreground">Competitor</span> tracker on the Trackers page, then log mentions linked to it here.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {(competitors.data ?? []).map(m => (
                      <div key={m.id} className="flex items-start gap-3 py-3 group">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-medium">{m.title}</p>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <SentimentBadge sentiment={m.sentiment} />
                              <Button size="icon" variant="ghost" className="w-6 h-6 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
                                onClick={() => deleteMention.mutate({ mentionId: m.id })}>
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                            <Badge variant="outline" className="text-xs">{m.source}</Badge>
                            <span className="text-xs text-muted-foreground">{m.publishedAt ? format(new Date(m.publishedAt), "MMM d, yyyy") : ""}</span>
                            {m.url && <a href={m.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline flex items-center gap-0.5">View article <ExternalLink className="w-2.5 h-2.5" /></a>}
                          </div>
                          {m.excerpt && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{m.excerpt}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="industry_news">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <CardTitle className="text-base font-semibold">Industry News</CardTitle>
                <AddMentionDialog clientId={clientId} />
              </CardHeader>
              <CardContent className="pt-0">
                {(industryNews.data ?? []).length === 0 ? (
                  <div className="py-12 text-center text-muted-foreground text-sm space-y-2">
                    <p>No industry news tracked yet.</p>
                    <p className="text-xs">Add an <span className="font-medium text-foreground">Industry News</span> tracker on the Trackers page, then log articles linked to it here.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {(industryNews.data ?? []).map(m => (
                      <div key={m.id} className="flex items-start gap-3 py-3 group">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-medium">{m.title}</p>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <SentimentBadge sentiment={m.sentiment} />
                              <Button size="icon" variant="ghost" className="w-6 h-6 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
                                onClick={() => deleteMention.mutate({ mentionId: m.id })}>
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                            <Badge variant="outline" className="text-xs">{m.source}</Badge>
                            <span className="text-xs text-muted-foreground">{m.publishedAt ? format(new Date(m.publishedAt), "MMM d, yyyy") : ""}</span>
                            {m.url && <a href={m.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline flex items-center gap-0.5">View article <ExternalLink className="w-2.5 h-2.5" /></a>}
                          </div>
                          {m.excerpt && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{m.excerpt}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
