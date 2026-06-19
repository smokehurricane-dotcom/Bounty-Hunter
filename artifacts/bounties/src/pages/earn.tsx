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
} from "lucide-react";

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

  const allOpen = [...(openBounties ?? [])].sort((a, b) => b.reward - a.reward);
  const categories = Array.from(new Set(allOpen.map((b) => b.category))).sort();
  const sortedOpen = selectedCategory === "all"
    ? allOpen
    : allOpen.filter((b) => b.category === selectedCategory);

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
                      <a href={bounty.repoUrl} target="_blank" rel="noreferrer">
                        <Button size="sm" variant="outline" className="rounded-sm border-2 border-primary text-primary hover:bg-primary hover:text-primary-foreground h-10 w-10 p-0" title="View Code">
                          <Github className="h-4 w-4" />
                        </Button>
                      </a>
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
          <h2 className="text-xl font-bold uppercase tracking-tight">
            Open Bounties
            <span className="font-mono text-sm text-muted-foreground font-normal ml-2">
              — sorted by reward
            </span>
          </h2>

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
                All ({allOpen.length})
              </button>
              {categories.map((cat) => {
                const count = allOpen.filter((b) => b.category === cat).length;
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
        ) : sortedOpen.length === 0 ? (
          <div className="py-20 text-center border-2 border-dashed border-border rounded-sm bg-card/50">
            <CheckCircle className="h-10 w-10 text-muted-foreground mx-auto mb-4 opacity-50" />
            <h3 className="text-lg font-bold uppercase tracking-tight">All bounties claimed</h3>
            <p className="text-muted-foreground font-mono text-sm mt-2">Check back soon for new opportunities.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {sortedOpen.map((bounty, i) => (
              <div
                key={bounty.id}
                className="group flex flex-col md:flex-row md:items-center gap-0 rounded-sm border-2 border-border bg-card hover:border-primary/40 transition-colors overflow-hidden"
              >
                {/* Rank */}
                <div className="hidden md:flex items-center justify-center w-14 shrink-0 self-stretch border-r-2 border-border bg-secondary/30 font-mono text-xl font-bold text-muted-foreground">
                  {i + 1}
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
                  </div>
                  <h3 className="font-bold text-lg group-hover:text-primary transition-colors line-clamp-1">
                    {bounty.title}
                  </h3>
                  <p className="text-sm text-muted-foreground line-clamp-1">{bounty.description}</p>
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
            ))}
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
            const b = sortedOpen.find(x => x.id === claimingId);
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
