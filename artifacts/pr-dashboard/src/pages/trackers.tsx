import { useState } from "react";
import { useParams, Link } from "wouter";
import {
  useGetClient, getGetClientQueryKey,
  useListTrackers, getListTrackersQueryKey,
  useCreateTracker, useDeleteTracker, useUpdateTracker,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ArrowLeft, Plus, Trash2, Tags } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

const TRACKER_TYPES = ["keyword", "phrase", "brand", "product", "person", "competitor", "industry_news"] as const;

const TYPE_COLORS: Record<string, string> = {
  keyword: "bg-blue-100 text-blue-800 border-blue-200",
  phrase: "bg-purple-100 text-purple-800 border-purple-200",
  brand: "bg-green-100 text-green-800 border-green-200",
  product: "bg-orange-100 text-orange-800 border-orange-200",
  person: "bg-pink-100 text-pink-800 border-pink-200",
  competitor: "bg-red-100 text-red-800 border-red-200",
  industry_news: "bg-teal-100 text-teal-800 border-teal-200",
};

const TYPE_LABELS: Record<string, string> = {
  keyword: "Keyword",
  phrase: "Phrase",
  brand: "Brand",
  product: "Product",
  person: "Person",
  competitor: "Competitor",
  industry_news: "Industry News",
};

const TYPE_DESCRIPTIONS: Record<string, string> = {
  keyword: "A single word to monitor",
  phrase: "A multi-word expression to track",
  brand: "Your client's brand name",
  product: "A specific product or service name",
  person: "An individual's name (CEO, spokesperson…)",
  competitor: "A competing brand or company to watch",
  industry_news: "An industry topic, trend, or sector to follow",
};

function AddTrackerDialog({ clientId }: { clientId: number }) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [type, setType] = useState<typeof TRACKER_TYPES[number]>("keyword");
  const qc = useQueryClient();
  const { toast } = useToast();
  const createTracker = useCreateTracker({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListTrackersQueryKey(clientId) });
        setOpen(false);
        setTerm("");
        setType("keyword");
        toast({ title: "Tracker added", description: `Now tracking "${term}"` });
      },
      onError: () => toast({ title: "Error", variant: "destructive" }),
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2"><Plus className="w-4 h-4" /> Add Tracker</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Add Tracker</DialogTitle></DialogHeader>
        <div className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label>Term or Phrase to Track *</Label>
            <Input
              placeholder="e.g. product launch, CEO name, brand slogan..."
              value={term}
              onChange={e => setTerm(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Type *</Label>
            <div className="flex flex-wrap gap-2">
              {TRACKER_TYPES.map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-all ${type === t ? "ring-2 ring-primary ring-offset-1 " + TYPE_COLORS[t] : "border-border text-muted-foreground hover:bg-secondary"}`}
                >
                  {TYPE_LABELS[t]}
                </button>
              ))}
            </div>
            {type && (
              <p className="text-xs text-muted-foreground mt-1">{TYPE_DESCRIPTIONS[type]}</p>
            )}
          </div>
          <Button
            className="w-full"
            disabled={!term.trim() || createTracker.isPending}
            onClick={() => createTracker.mutate({ clientId, data: { term: term.trim(), type, isActive: true } })}
          >
            {createTracker.isPending ? "Adding..." : "Add Tracker"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function TrackersPage() {
  const params = useParams<{ id: string }>();
  const clientId = parseInt(params.id);
  const qc = useQueryClient();
  const { toast } = useToast();

  const client = useGetClient(clientId, { query: { enabled: !!clientId, queryKey: getGetClientQueryKey(clientId) } });
  const trackers = useListTrackers(clientId, { query: { enabled: !!clientId, queryKey: getListTrackersQueryKey(clientId) } });

  const deleteTracker = useDeleteTracker({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListTrackersQueryKey(clientId) });
        toast({ title: "Tracker removed" });
      },
    },
  });

  const updateTracker = useUpdateTracker({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListTrackersQueryKey(clientId) });
      },
    },
  });

  if (trackers.isLoading) {
    return <DashboardLayout><div className="space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-64" /></div></DashboardLayout>;
  }

  const activeTrackers = (trackers.data ?? []).filter(t => t.isActive);
  const inactiveTrackers = (trackers.data ?? []).filter(t => !t.isActive);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href={`/clients/${clientId}`}>
              <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground -ml-2">
                <ArrowLeft className="w-4 h-4" /> {client.data?.name ?? "Client"}
              </Button>
            </Link>
            <div className="w-px h-5 bg-border" />
            <div>
              <h1 className="text-2xl font-bold">Trackers</h1>
              <p className="text-sm text-muted-foreground">
                {activeTrackers.length} active tracker{activeTrackers.length !== 1 ? "s" : ""}
              </p>
            </div>
          </div>
          <AddTrackerDialog clientId={clientId} />
        </div>

        {(trackers.data ?? []).length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center py-16 text-center">
              <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-4">
                <Tags className="w-7 h-7" />
              </div>
              <h3 className="font-semibold text-lg mb-1">No trackers yet</h3>
              <p className="text-muted-foreground text-sm mb-6 max-w-xs">
                Add keywords, brand names, competitors, or industry topics to track how they appear in coverage.
              </p>
              <AddTrackerDialog clientId={clientId} />
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {activeTrackers.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-semibold">Active Trackers</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="divide-y divide-border">
                    {activeTrackers.map(tracker => (
                      <div key={tracker.id} className="flex items-center gap-3 py-3 group">
                        <Switch
                          checked={tracker.isActive}
                          onCheckedChange={(checked) =>
                            updateTracker.mutate({ trackerId: tracker.id, data: { isActive: checked } })
                          }
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-medium text-sm">{tracker.term}</p>
                            <Badge className={`text-xs ${TYPE_COLORS[tracker.type]}`}>{TYPE_LABELS[tracker.type] ?? tracker.type}</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Added {tracker.createdAt ? format(new Date(tracker.createdAt), "MMM d, yyyy") : ""}
                          </p>
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="w-7 h-7 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                          onClick={() => deleteTracker.mutate({ trackerId: tracker.id })}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {inactiveTrackers.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-semibold text-muted-foreground">Paused Trackers</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="divide-y divide-border">
                    {inactiveTrackers.map(tracker => (
                      <div key={tracker.id} className="flex items-center gap-3 py-3 group opacity-60">
                        <Switch
                          checked={tracker.isActive}
                          onCheckedChange={(checked) =>
                            updateTracker.mutate({ trackerId: tracker.id, data: { isActive: checked } })
                          }
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-sm">{tracker.term}</p>
                            <Badge variant="outline" className="text-xs">{TYPE_LABELS[tracker.type] ?? tracker.type}</Badge>
                          </div>
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="w-7 h-7 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                          onClick={() => deleteTracker.mutate({ trackerId: tracker.id })}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
