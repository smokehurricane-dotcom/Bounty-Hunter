import { useState } from "react";
import { Link } from "wouter";
import {
  useListBounties,
  useClaimBounty,
  useCreateSubmission,
  getListBountiesQueryKey,
  getGetBountyQueryKey,
  getListSubmissionsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  ArrowRight,
  Crosshair,
  CheckCircle,
  Clock,
  Flag,
  ExternalLink,
  Pencil,
  SlidersHorizontal,
  Zap,
  EyeOff,
  Eye,
  AlertTriangle,
} from "lucide-react";
import { RepoLink } from "@/components/repo-link";
import { scoreBounty, scoreLabel } from "@/lib/fit-score";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useHunterHandle, useClaimedBounties } from "@/hooks/use-hunter";

const handleSchema = z.object({
  handle: z.string().min(2, "Handle must be at least 2 characters"),
});

const submitSchema = z.object({
  content: z.string().min(10, "Describe your work in at least 10 characters"),
  url: z.string().url("Must be a valid URL").optional().or(z.literal("")),
});

const SCORE_STYLES: Record<string, { bg: string; text: string; border: string; label: string }> = {
  hot:  { bg: "bg-primary/20",       text: "text-primary",         border: "border-primary",       label: "HOT MATCH" },
  good: { bg: "bg-green-500/15",     text: "text-green-400",       border: "border-green-500",     label: "GOOD FIT" },
  ok:   { bg: "bg-yellow-500/15",    text: "text-yellow-400",      border: "border-yellow-500/60", label: "POSSIBLE" },
  low:  { bg: "bg-zinc-800/60",      text: "text-muted-foreground", border: "border-border",       label: "LOW FIT" },
};

export function Earn() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { handle, setHandle, clearHandle, hasHandle } = useHunterHandle();
  const { claimedIds, addClaimed } = useClaimedBounties();

  const [setupOpen, setSetupOpen] = useState(!hasHandle);
  const [editHandleOpen, setEditHandleOpen] = useState(false);
  const [claimingId, setClaimingId] = useState<number | null>(null);
  const [submittingId, setSubmittingId] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [hideRed, setHideRed] = useState(true);
  const [sortByScore, setSortByScore] = useState(true);

  const { data: openBounties, isLoading: openLoading } = useListBounties({ status: "open" });
  const { data: claimedBounties, isLoading: claimedLoading } = useListBounties({ status: "claimed" });

  const claimMutation = useClaimBounty();
  const submitMutation = useCreateSubmission();

  const handleForm = useForm<z.infer<typeof handleSchema>>({
    resolver: zodResolver(handleSchema),
    defaultValues: { handle: handle },
  });

  const submitForm = useForm<z.infer<typeof submitSchema>>({
    resolver: zodResolver(submitSchema),
    defaultValues: { content: "", url: "" },
  });

  const myActiveBounties = claimedBounties?.filter((b) => b.claimedBy === handle) ?? [];

  const onSetHandle = (values: z.infer<typeof handleSchema>) => {
    setHandle(values.handle.trim());
    setSetupOpen(false);
    setEditHandleOpen(false);
    toast({ title: "Identity set", description: `Hunting as ${values.handle.trim()}` });
  };

  const onClaim = (id: number) => {
    if (!hasHandle) { setSetupOpen(true); return; }
    claimMutation.mutate(
      { id, data: { claimedBy: handle } },
      {
        onSuccess: () => {
          addClaimed(id);
          setClaimingId(null);
          queryClient.invalidateQueries({ queryKey: getListBountiesQueryKey({ status: "open" }) });
          queryClient.invalidateQueries({ queryKey: getListBountiesQueryKey({ status: "claimed" }) });
          queryClient.invalidateQueries({ queryKey: getGetBountyQueryKey(id) });
          toast({ title: "Bounty Claimed", description: "It's yours to conquer. Submit your work when ready." });
        },
        onError: () => toast({ variant: "destructive", title: "Failed", description: "Could not claim bounty." }),
      }
    );
  };

  const onSubmitWork = (values: z.infer<typeof submitSchema>) => {
    if (!submittingId) return;
    submitMutation.mutate(
      {
        id: submittingId,
        data: { submittedBy: handle, content: values.content, url: values.url || null },
      },
      {
        onSuccess: () => {
          setSubmittingId(null);
          submitForm.reset();
          queryClient.invalidateQueries({ queryKey: getGetBountyQueryKey(submittingId) });
          queryClient.invalidateQueries({ queryKey: getListSubmissionsQueryKey(submittingId) });
          toast({ title: "Work Submitted", description: "Pending review by the bounty poster." });
        },
        onError: () => toast({ variant: "destructive", title: "Failed", description: "Could not submit work." }),
      }
    );
  };

  const scoredOpen = (openBounties ?? []).map((b) => ({
    ...b,
    fit: scoreBounty({ title: b.title, description: b.description, category: b.category, repoUrl: b.repoUrl }),
  }));

  const categories = Array.from(new Set(scoredOpen.map((b) => b.category))).sort();

  const filtered = scoredOpen
    .filter((b) => selectedCategory === "all" || b.category === selectedCategory)
    .filter((b) => !hideRed || !b.fit.isRedFlagged);

  const sorted = [...filtered].sort((a, b) =>
    sortByScore ? b.fit.score - a.fit.score : b.reward - a.reward
  );

  const redCount = scoredOpen.filter((b) => b.fit.isRedFlagged).length;

  return (
    <div className="container mx-auto px-4 md:px-8 py-8 flex flex-col gap-10">

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold tracking-tight uppercase">Earn Bounties</h1>
          <p className="text-muted-foreground mt-2 font-mono text-sm uppercase">
            Claim tasks, deliver work, collect rewards
          </p>
        </div>

        {hasHandle ? (
          <div className="flex items-center gap-3">
            <div className="px-4 py-2 border-2 border-primary bg-primary/10 rounded-sm font-mono text-sm">
              <span className="text-muted-foreground text-xs uppercase mr-2">Hunting as</span>
              <span className="font-bold text-primary">{handle}</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="rounded-sm font-mono text-xs uppercase h-9"
              onClick={() => { handleForm.setValue("handle", handle); setEditHandleOpen(true); }}
            >
              <Pencil className="h-3 w-3 mr-1" /> Edit
            </Button>
          </div>
        ) : (
          <Button
            className="font-bold rounded-sm h-10 px-6 skew-x-[-10deg] shadow-[4px_4px_0_0_hsl(0,0%,15%)]"
            onClick={() => setSetupOpen(true)}
          >
            <div className="skew-x-[10deg] flex items-center gap-2">
              <Crosshair className="h-4 w-4" /> Set Your Handle
            </div>
          </Button>
        )}
      </div>

      {/* My Active Bounties */}
      {hasHandle && (
        <section>
          <h2 className="text-xl font-bold uppercase tracking-tight mb-4 flex items-center gap-2">
            <Crosshair className="h-5 w-5 text-primary" />
            My Active Bounties
            <span className="font-mono text-sm text-muted-foreground font-normal">({myActiveBounties.length})</span>
          </h2>

          {claimedLoading ? (
            <Skeleton className="h-24 w-full rounded-sm" />
          ) : myActiveBounties.length === 0 ? (
            <div className="py-8 text-center border-2 border-dashed border-border rounded-sm bg-card/50">
              <p className="font-mono text-sm uppercase text-muted-foreground">No active bounties yet — claim one below.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myActiveBounties.map((bounty) => (
                <div
                  key={bounty.id}
                  className="p-6 rounded-sm border-2 border-primary bg-primary/5 flex flex-col gap-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Badge variant="outline" className="rounded-sm font-mono text-[10px] uppercase mb-2">
                        {bounty.category}
                      </Badge>
                      <h3 className="font-bold text-lg leading-tight line-clamp-2">{bounty.title}</h3>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-2xl font-bold text-primary">{bounty.reward}</div>
                      <div className="text-xs font-mono text-muted-foreground">{bounty.currency}</div>
                    </div>
                  </div>

                  {bounty.deadline && (
                    <div className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
                      <Flag className="h-3 w-3" /> Due: {new Date(bounty.deadline).toLocaleDateString()}
                    </div>
                  )}

                  <div className="flex gap-2 mt-auto">
                    <Button
                      size="sm"
                      className="flex-1 rounded-sm font-bold skew-x-[-8deg] h-10"
                      onClick={() => { setSubmittingId(bounty.id); submitForm.reset(); }}
                    >
                      <div className="skew-x-[8deg]">Submit Work</div>
                    </Button>
                    {bounty.repoUrl ? (
                      <RepoLink url={bounty.repoUrl} variant="icon" />
                    ) : (
                      <Link href={`/bounties/${bounty.id}`}>
                        <Button size="sm" variant="outline" className="rounded-sm border-2 h-10 w-10 p-0" title="View Details">
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <Separator className="bg-border" />

      {/* Open Bounties */}
      <section>
        <div className="flex flex-col gap-4 mb-5">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <h2 className="text-xl font-bold uppercase tracking-tight">
              Open Bounties
              <span className="font-mono text-sm text-muted-foreground font-normal ml-2">
                — {sortByScore ? "sorted by fit score" : "sorted by reward"}
              </span>
            </h2>

            {/* Controls */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => setSortByScore((v) => !v)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-sm border-2 font-mono text-xs uppercase font-bold transition-colors ${
                  sortByScore
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-card text-muted-foreground hover:border-primary/50"
                }`}
              >
                <Zap className="h-3 w-3" /> Fit Score
              </button>
              <button
                onClick={() => setHideRed((v) => !v)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-sm border-2 font-mono text-xs uppercase font-bold transition-colors ${
                  hideRed
                    ? "border-red-500/60 bg-red-500/10 text-red-400"
                    : "border-border bg-card text-muted-foreground hover:border-red-500/50"
                }`}
              >
                {hideRed ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                {hideRed ? `${redCount} hidden` : "Show all"}
              </button>
            </div>
          </div>

          {/* Category filter chips */}
          {!openLoading && categories.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <SlidersHorizontal className="h-4 w-4 text-muted-foreground shrink-0" />
              <button
                onClick={() => setSelectedCategory("all")}
                className={`px-3 py-1 rounded-sm border-2 font-mono text-xs uppercase font-bold transition-colors ${
                  selectedCategory === "all"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground"
                }`}
              >
                All ({scoredOpen.filter((b) => !hideRed || !b.fit.isRedFlagged).length})
              </button>
              {categories.map((cat) => {
                const count = scoredOpen.filter((b) => b.category === cat && (!hideRed || !b.fit.isRedFlagged)).length;
                return (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1 rounded-sm border-2 font-mono text-xs uppercase font-bold transition-colors ${
                      selectedCategory === cat
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground"
                    }`}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {openLoading ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-sm" />
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <div className="py-20 text-center border-2 border-dashed border-border rounded-sm bg-card/50">
            <CheckCircle className="h-10 w-10 text-muted-foreground mx-auto mb-4 opacity-50" />
            <h3 className="text-lg font-bold uppercase tracking-tight">No bounties found</h3>
            <p className="text-muted-foreground font-mono text-sm mt-2">
              {hideRed && redCount > 0 ? `${redCount} red-flagged bounties hidden.` : "Check back soon."}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {sorted.map((bounty) => {
              const fit = bounty.fit;
              const level = scoreLabel(fit.score);
              const style = SCORE_STYLES[level];

              return (
                <div
                  key={bounty.id}
                  className={`group flex flex-col md:flex-row md:items-stretch gap-0 rounded-sm border-2 bg-card transition-colors overflow-hidden ${
                    fit.isRedFlagged
                      ? "border-red-900/50 hover:border-red-700/60"
                      : level === "hot"
                      ? "border-primary/60 hover:border-primary"
                      : "border-border hover:border-primary/40"
                  }`}
                >
                  {/* Fit Score Column */}
                  <div
                    className={`flex flex-col items-center justify-center w-20 shrink-0 self-stretch border-r-2 ${style.border} ${style.bg} px-2 py-3 gap-1`}
                  >
                    <span className={`text-2xl font-bold tabular-nums ${style.text}`}>{fit.score}</span>
                    <span className={`font-mono text-[9px] uppercase font-bold leading-none text-center ${style.text} opacity-80`}>
                      {style.label}
                    </span>
                  </div>

                  {/* Info */}
                  <div className="flex-1 p-5 flex flex-col gap-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="rounded-sm font-mono text-[10px] uppercase bg-secondary/50">
                        {bounty.category}
                      </Badge>
                      {bounty.deadline && (
                        <span className="font-mono text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Due {new Date(bounty.deadline).toLocaleDateString()}
                        </span>
                      )}
                      {fit.isRedFlagged && (
                        <span className="flex items-center gap-1 font-mono text-[10px] uppercase text-red-400 border border-red-700/50 bg-red-900/20 px-2 py-0.5 rounded-sm">
                          <AlertTriangle className="h-2.5 w-2.5" /> Red Flag
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-lg group-hover:text-primary transition-colors line-clamp-1">
                      {bounty.title}
                    </h3>
                    <p className="text-sm text-muted-foreground line-clamp-1">{bounty.description}</p>

                    {/* Green match tags */}
                    {fit.greenMatches.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {fit.greenMatches.map((tag) => (
                          <span
                            key={tag}
                            className="px-1.5 py-0.5 rounded-sm bg-green-900/30 border border-green-700/40 text-green-400 font-mono text-[10px] uppercase"
                          >
                            {tag}
                          </span>
                        ))}
                        {fit.redReasons.map((reason) => (
                          <span
                            key={reason}
                            className="px-1.5 py-0.5 rounded-sm bg-red-900/20 border border-red-700/30 text-red-400 font-mono text-[10px] uppercase"
                          >
                            ✕ {reason}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Reward + actions */}
                  <div className="flex items-center gap-4 px-5 py-4 border-t-2 md:border-t-0 md:border-l-2 border-border bg-secondary/10 shrink-0">
                    <div className="text-right">
                      <div className="text-2xl font-bold text-primary">{bounty.reward}</div>
                      <div className="text-xs font-mono text-muted-foreground">{bounty.currency}</div>
                    </div>
                    <div className="flex flex-col gap-2">
                      <Button
                        size="sm"
                        className="rounded-sm font-bold skew-x-[-8deg] h-9 px-5 shadow-[3px_3px_0_0_hsl(0,0%,15%)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0_0_hsl(0,0%,15%)] transition-all"
                        onClick={() => {
                          if (!hasHandle) { setSetupOpen(true); return; }
                          setClaimingId(bounty.id);
                        }}
                        disabled={claimMutation.isPending && claimingId === bounty.id}
                      >
                        <div className="skew-x-[8deg] flex items-center gap-1.5">
                          Claim <ArrowRight className="h-3.5 w-3.5" />
                        </div>
                      </Button>
                      <Link href={`/bounties/${bounty.id}`}>
                        <Button size="sm" variant="ghost" className="rounded-sm font-mono text-xs uppercase h-7 w-full">
                          Details
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Handle Setup Dialog */}
      <Dialog open={setupOpen || editHandleOpen} onOpenChange={(o) => { setSetupOpen(o); setEditHandleOpen(o); }}>
        <DialogContent className="sm:max-w-sm rounded-sm border-2 border-border shadow-[8px_8px_0_0_hsl(0,0%,15%)]">
          <DialogHeader>
            <DialogTitle className="uppercase tracking-tight text-2xl font-bold">
              {hasHandle ? "Change Handle" : "Set Your Handle"}
            </DialogTitle>
            <DialogDescription className="font-mono text-xs uppercase">
              Your public identity on the bounty board.
            </DialogDescription>
          </DialogHeader>
          <Form {...handleForm}>
            <form onSubmit={handleForm.handleSubmit(onSetHandle)} className="space-y-6 pt-2">
              <FormField
                control={handleForm.control}
                name="handle"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-mono uppercase text-xs">Handle</FormLabel>
                    <FormControl>
                      <Input placeholder="hunter_99" className="rounded-sm border-2 font-mono" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex gap-2">
                <Button type="submit" className="flex-1 font-bold rounded-sm h-11 uppercase tracking-widest">
                  {hasHandle ? "Update" : "Start Hunting"}
                </Button>
                {hasHandle && (
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-sm border-2 font-mono text-xs uppercase"
                    onClick={() => { clearHandle(); setSetupOpen(false); setEditHandleOpen(false); }}
                  >
                    Clear
                  </Button>
                )}
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Claim Confirm Dialog */}
      <Dialog open={claimingId !== null} onOpenChange={(o) => { if (!o) setClaimingId(null); }}>
        <DialogContent className="sm:max-w-sm rounded-sm border-2 border-border shadow-[8px_8px_0_0_hsl(0,0%,15%)]">
          <DialogHeader>
            <DialogTitle className="uppercase tracking-tight text-2xl font-bold">Confirm Claim</DialogTitle>
            <DialogDescription className="font-mono text-xs uppercase">
              Committing as <span className="text-primary font-bold">{handle}</span>
            </DialogDescription>
          </DialogHeader>
          {claimingId && (() => {
            const b = sorted.find(x => x.id === claimingId);
            return b ? (
              <div className="space-y-6 pt-2">
                <div className="p-4 border-2 border-border rounded-sm bg-secondary/20">
                  <p className="font-bold line-clamp-2">{b.title}</p>
                  <div className="text-2xl font-bold text-primary mt-2">{b.reward} <span className="text-sm font-mono">{b.currency}</span></div>
                </div>
                <Button
                  className="w-full font-bold rounded-sm h-12 uppercase tracking-widest"
                  onClick={() => onClaim(b.id)}
                  disabled={claimMutation.isPending}
                >
                  {claimMutation.isPending ? "Claiming..." : "Lock It In"}
                </Button>
              </div>
            ) : null;
          })()}
        </DialogContent>
      </Dialog>

      {/* Submit Work Dialog */}
      <Dialog open={submittingId !== null} onOpenChange={(o) => { if (!o) setSubmittingId(null); }}>
        <DialogContent className="sm:max-w-lg rounded-sm border-2 border-border shadow-[8px_8px_0_0_hsl(0,0%,15%)]">
          <DialogHeader>
            <DialogTitle className="uppercase tracking-tight text-2xl font-bold">Submit Work</DialogTitle>
            <DialogDescription className="font-mono text-xs uppercase">
              Submitting as <span className="text-primary font-bold">{handle}</span>
            </DialogDescription>
          </DialogHeader>
          <Form {...submitForm}>
            <form onSubmit={submitForm.handleSubmit(onSubmitWork)} className="space-y-5 pt-2">
              <FormField
                control={submitForm.control}
                name="url"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-mono uppercase text-xs">Proof URL (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="https://github.com/..." className="rounded-sm border-2 font-mono text-sm" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={submitForm.control}
                name="content"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-mono uppercase text-xs">Work Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Explain what you built, how it works, and how to verify it..."
                        className="rounded-sm border-2 min-h-[120px] font-mono text-sm"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button
                type="submit"
                className="w-full font-bold rounded-sm h-12 uppercase tracking-widest"
                disabled={submitMutation.isPending}
              >
                {submitMutation.isPending ? "Sending..." : "Send for Review"}
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
