import { useState } from "react";
import { useGetDashboardOverview, getGetDashboardOverviewQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { BarChart3, MessageSquare, Sparkles, Star, TrendingUp, Users, ArrowRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

function SentimentBadge({ score }: { score: number }) {
  if (score > 20) return <Badge className="bg-green-100 text-green-800 border-green-200">Positive {score > 0 ? "+" : ""}{score}%</Badge>;
  if (score < -20) return <Badge className="bg-red-100 text-red-800 border-red-200">Negative {score}%</Badge>;
  return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Neutral {score}%</Badge>;
}

function StatCard({ title, value, icon: Icon, subtitle }: { title: string; value: string | number; icon: any; subtitle?: string }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-3xl font-bold mt-1">{value}</p>
            {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
          </div>
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
            <Icon className="w-5 h-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const overview = useGetDashboardOverview({ query: { queryKey: getGetDashboardOverviewQueryKey() } });
  const qc = useQueryClient();
  const { toast } = useToast();
  const [seeding, setSeeding] = useState(false);

  async function loadDemoData() {
    setSeeding(true);
    try {
      const res = await fetch("/api/seed-demo", { method: "POST", credentials: "include" });
      const data = await res.json();
      if (res.ok && !data.skipped) {
        toast({ title: "Demo data loaded!", description: "Sample clients and coverage data has been added." });
        qc.invalidateQueries({ queryKey: getGetDashboardOverviewQueryKey() });
      } else if (data.skipped) {
        toast({ title: "Data already exists", description: "Your workspace already has clients." });
      }
    } catch {
      toast({ title: "Error", description: "Failed to load demo data.", variant: "destructive" });
    } finally {
      setSeeding(false);
    }
  }

  if (overview.isLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Skeleton className="h-8 w-48" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28" />)}
          </div>
          <Skeleton className="h-64" />
        </div>
      </DashboardLayout>
    );
  }

  const data = overview.data;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Overview</h1>
          <p className="text-muted-foreground">Your PR intelligence summary for the last 30 days.</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Clients" value={data?.totalClients ?? 0} icon={Users} />
          <StatCard title="Media Mentions" value={data?.totalMentionsThisMonth ?? 0} icon={MessageSquare} subtitle="This month" />
          <StatCard title="Reviews" value={data?.totalReviewsThisMonth ?? 0} icon={Star} subtitle="This month" />
          <StatCard title="Social Mentions" value={data?.totalSocialThisMonth ?? 0} icon={TrendingUp} subtitle="This month" />
        </div>

        {data?.clientBreakdown && data.clientBreakdown.length > 0 ? (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg font-semibold">Client Performance</CardTitle>
              <Link href="/clients">
                <Button variant="ghost" size="sm" className="text-primary gap-1">
                  View all <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              <div className="divide-y divide-border">
                {data.clientBreakdown.map((client) => (
                  <Link key={client.clientId} href={`/clients/${client.clientId}`}>
                    <div className="flex items-center justify-between py-3 hover:bg-secondary/40 rounded-lg px-2 -mx-2 transition-colors cursor-pointer">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                          {client.clientName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-sm">{client.clientName}</p>
                          <p className="text-xs text-muted-foreground">{client.mentionCount} mentions</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {client.averageRating != null && (
                          <div className="text-right hidden sm:block">
                            <p className="text-xs text-muted-foreground">Avg Rating</p>
                            <p className="text-sm font-semibold flex items-center gap-1">
                              <Star className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />
                              {client.averageRating.toFixed(1)}
                            </p>
                          </div>
                        )}
                        <SentimentBadge score={client.sentimentScore} />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-4">
                <BarChart3 className="w-7 h-7" />
              </div>
              <h3 className="font-semibold text-lg mb-1">No clients yet</h3>
              <p className="text-muted-foreground text-sm mb-4 max-w-xs">Add your first client to start tracking media mentions, reviews, and social coverage.</p>
              <div className="flex flex-col sm:flex-row gap-3">
                <Button onClick={loadDemoData} variant="outline" disabled={seeding} className="gap-2">
                  <Sparkles className="w-4 h-4" />
                  {seeding ? "Loading demo..." : "Load Demo Data"}
                </Button>
                <Link href="/clients">
                  <Button>Add your first client</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
