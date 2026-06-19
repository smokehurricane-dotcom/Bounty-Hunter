import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useGetBounty, useListSubmissions, useClaimBounty, useCreateSubmission, useReviewSubmission, getGetBountyQueryKey, getListSubmissionsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { ArrowLeft, Clock, Shield, Flag, FileText, CheckCircle, XCircle } from "lucide-react";
import { RepoLink } from "@/components/repo-link";
import { BountyDescription } from "@/components/bounty-description";
import { JudgmentPanel } from "@/components/judgment-panel";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";

const claimSchema = z.object({
  claimedBy: z.string().min(2, "Name/Handle required"),
});

const submissionSchema = z.object({
  submittedBy: z.string().min(2, "Name/Handle required"),
  content: z.string().min(10, "Provide details about your work"),
  url: z.string().url("Must be a valid URL").optional().or(z.literal('')),
});

const reviewSchema = z.object({
  reviewNote: z.string().optional(),
});

export const BountyDetail = () => {
  const params = useParams();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [claimOpen, setClaimOpen] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);

  const { data: bounty, isLoading: bountyLoading } = useGetBounty(id);
  const { data: submissions, isLoading: submissionsLoading } = useListSubmissions(id);

  const claimBounty = useClaimBounty();
  const createSubmission = useCreateSubmission();
  const reviewSubmission = useReviewSubmission();

  const claimForm = useForm<z.infer<typeof claimSchema>>({
    resolver: zodResolver(claimSchema),
    defaultValues: { claimedBy: "" },
  });

  const submitForm = useForm<z.infer<typeof submissionSchema>>({
    resolver: zodResolver(submissionSchema),
    defaultValues: { submittedBy: "", content: "", url: "" },
  });

  const reviewForm = useForm<z.infer<typeof reviewSchema>>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { reviewNote: "" },
  });

  if (bountyLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Skeleton className="h-10 w-32 mb-8" />
        <Skeleton className="h-40 w-full mb-8" />
        <div className="grid grid-cols-3 gap-8">
          <Skeleton className="col-span-2 h-96 w-full" />
          <Skeleton className="col-span-1 h-64 w-full" />
        </div>
      </div>
    );
  }

  if (!bounty) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <h1 className="text-4xl font-bold uppercase">Bounty Not Found</h1>
        <Button onClick={() => setLocation("/bounties")} className="mt-8 rounded-sm font-bold skew-x-[-10deg]">
          <div className="skew-x-[10deg]">Return to Board</div>
        </Button>
      </div>
    );
  }

  const onClaim = (values: z.infer<typeof claimSchema>) => {
    claimBounty.mutate({ id, data: values }, {
      onSuccess: () => {
        toast({ title: "Bounty Claimed", description: "You have successfully claimed this bounty." });
        queryClient.invalidateQueries({ queryKey: getGetBountyQueryKey(id) });
        setClaimOpen(false);
      },
      onError: () => toast({ variant: "destructive", title: "Error", description: "Could not claim bounty." })
    });
  };

  const onSubmitWork = (values: z.infer<typeof submissionSchema>) => {
    createSubmission.mutate({ id, data: {
      submittedBy: values.submittedBy,
      content: values.content,
      url: values.url || null
    }}, {
      onSuccess: () => {
        toast({ title: "Work Submitted", description: "Your submission is pending review." });
        queryClient.invalidateQueries({ queryKey: getGetBountyQueryKey(id) });
        queryClient.invalidateQueries({ queryKey: getListSubmissionsQueryKey(id) });
        setSubmitOpen(false);
        submitForm.reset();
      },
      onError: () => toast({ variant: "destructive", title: "Error", description: "Could not submit work." })
    });
  };

  const onReview = (subId: number, status: "approved" | "rejected", note?: string) => {
    reviewSubmission.mutate({ id, submissionId: subId, data: { status, reviewNote: note || null } }, {
      onSuccess: () => {
        toast({ title: `Submission ${status}`, description: `The submission has been ${status}.` });
        queryClient.invalidateQueries({ queryKey: getGetBountyQueryKey(id) });
        queryClient.invalidateQueries({ queryKey: getListSubmissionsQueryKey(id) });
        reviewForm.reset();
      },
      onError: () => toast({ variant: "destructive", title: "Error", description: "Review failed." })
    });
  };

  return (
    <div className="container mx-auto px-4 md:px-8 py-8">
      <Button 
        variant="ghost" 
        className="mb-6 font-mono text-xs uppercase rounded-sm"
        onClick={() => setLocation("/bounties")}
      >
        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Board
      </Button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-8">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <Badge variant="outline" className="rounded-sm font-mono text-xs uppercase bg-secondary/50 border-primary/50 text-primary">
                {bounty.category}
              </Badge>
              <div className="font-mono text-xs uppercase text-muted-foreground flex items-center gap-1.5">
                <div className={`w-2 h-2 rounded-full ${bounty.status === 'open' ? 'bg-green-500' : bounty.status === 'claimed' ? 'bg-yellow-500' : bounty.status === 'completed' ? 'bg-primary' : 'bg-muted'}`} />
                {bounty.status}
              </div>
            </div>
            
            <h1 className="text-4xl md:text-5xl font-bold uppercase tracking-tight leading-none mb-6">
              {bounty.title}
            </h1>
            
            <div className="flex items-center gap-6 font-mono text-sm text-muted-foreground border-y-2 border-border py-4 flex-wrap">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                {new Date(bounty.createdAt).toLocaleDateString()}
              </div>
              {bounty.deadline && (
                <div className="flex items-center gap-2 text-primary">
                  <Flag className="h-4 w-4" />
                  Due: {new Date(bounty.deadline).toLocaleDateString()}
                </div>
              )}
              {bounty.repoUrl && (
                <RepoLink url={bounty.repoUrl} variant="inline" />
              )}
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-xl font-bold uppercase tracking-tight border-b-2 border-border pb-2 inline-block">Task Description</h3>
            <BountyDescription text={bounty.description} />
          </div>

          {/* Submissions Section */}
          <div className="pt-8">
            <h3 className="text-2xl font-bold uppercase tracking-tight mb-6">Submissions ({submissions?.length || 0})</h3>
            
            <div className="space-y-4">
              {submissionsLoading ? (
                <Skeleton className="h-32 w-full rounded-sm" />
              ) : submissions?.length ? (
                submissions.map(sub => (
                  <div key={sub.id} className={`p-6 rounded-sm border-2 ${sub.status === 'approved' ? 'border-primary bg-primary/5' : sub.status === 'rejected' ? 'border-destructive/50' : 'border-border bg-card'}`}>
                    <div className="flex justify-between items-start mb-4">
                      <div className="font-mono text-sm font-bold uppercase text-primary">
                        {sub.submittedBy}
                      </div>
                      <Badge variant="outline" className={`rounded-sm font-mono text-xs uppercase ${sub.status === 'approved' ? 'bg-primary text-primary-foreground border-primary' : sub.status === 'rejected' ? 'bg-destructive text-destructive-foreground' : ''}`}>
                        {sub.status}
                      </Badge>
                    </div>
                    <p className="text-sm mb-4">{sub.content}</p>
                    {sub.url && (
                      <a href={sub.url} target="_blank" rel="noreferrer" className="text-sm text-primary hover:underline flex items-center gap-1 font-mono uppercase mb-4">
                        <FileText className="h-4 w-4" /> View Work
                      </a>
                    )}
                    
                    {sub.reviewNote && (
                      <div className="mt-4 p-3 bg-background border-l-2 border-primary text-sm font-mono italic text-muted-foreground">
                        " {sub.reviewNote} "
                      </div>
                    )}

                    {bounty.status !== 'completed' && sub.status === 'pending' && (
                      <div className="mt-6 pt-4 border-t border-border flex flex-col gap-4">
                        <h4 className="font-mono text-xs uppercase font-bold text-muted-foreground">Review Submission (Owner Only)</h4>
                        <Form {...reviewForm}>
                          <form className="flex flex-col gap-3" onSubmit={(e) => e.preventDefault()}>
                            <FormField
                              control={reviewForm.control}
                              name="reviewNote"
                              render={({ field }) => (
                                <FormItem>
                                  <FormControl>
                                    <Input placeholder="Optional review note..." className="rounded-sm font-mono text-sm" {...field} />
                                  </FormControl>
                                </FormItem>
                              )}
                            />
                            <div className="flex gap-2">
                              <Button 
                                type="button" 
                                size="sm" 
                                className="rounded-sm bg-green-600 hover:bg-green-700 text-white font-bold"
                                onClick={() => onReview(sub.id, "approved", reviewForm.getValues().reviewNote)}
                              >
                                <CheckCircle className="mr-2 h-4 w-4" /> Approve
                              </Button>
                              <Button 
                                type="button" 
                                size="sm" 
                                variant="destructive" 
                                className="rounded-sm font-bold"
                                onClick={() => onReview(sub.id, "rejected", reviewForm.getValues().reviewNote)}
                              >
                                <XCircle className="mr-2 h-4 w-4" /> Reject
                              </Button>
                            </div>
                          </form>
                        </Form>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="py-8 text-center border-2 border-dashed border-border rounded-sm">
                  <p className="font-mono text-sm uppercase text-muted-foreground">No submissions yet</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar / Actions */}
        <div className="space-y-6">
          <div className="p-8 border-2 border-primary bg-primary/5 rounded-sm shadow-[8px_8px_0_0_hsl(43,96%,56%)] flex flex-col items-center text-center">
            <div className="font-mono text-sm uppercase font-bold text-primary mb-2 tracking-widest">Reward</div>
            <div className="text-6xl font-bold text-foreground mb-1 leading-none">{bounty.reward}</div>
            <div className="text-xl font-bold text-muted-foreground">{bounty.currency}</div>
            
            <Separator className="my-8 bg-primary/20" />

            {bounty.status === 'open' && (
              <Dialog open={claimOpen} onOpenChange={setClaimOpen}>
                <DialogTrigger asChild>
                  <Button className="w-full h-14 font-bold rounded-sm text-lg skew-x-[-10deg] shadow-[4px_4px_0_0_hsl(0,0%,15%)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_0_hsl(0,0%,15%)] transition-all">
                    <div className="skew-x-[10deg] flex items-center gap-2">
                      <Shield className="h-5 w-5" /> Claim Bounty
                    </div>
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md rounded-sm border-2 border-border shadow-[8px_8px_0_0_hsl(0,0%,15%)]">
                  <DialogHeader>
                    <DialogTitle className="uppercase tracking-tight text-2xl font-bold">Claim Task</DialogTitle>
                    <DialogDescription className="font-mono text-xs uppercase">
                      Commit to delivering this bounty.
                    </DialogDescription>
                  </DialogHeader>
                  <Form {...claimForm}>
                    <form onSubmit={claimForm.handleSubmit(onClaim)} className="space-y-6 pt-4">
                      <FormField
                        control={claimForm.control}
                        name="claimedBy"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="font-mono uppercase text-xs">Your Name / Handle</FormLabel>
                            <FormControl>
                              <Input placeholder="hunter_99" className="rounded-sm border-2" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button type="submit" className="w-full font-bold rounded-sm h-12 uppercase tracking-widest" disabled={claimBounty.isPending}>
                        {claimBounty.isPending ? "Claiming..." : "Confirm Claim"}
                      </Button>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            )}

            {bounty.status === 'claimed' && (
              <div className="w-full flex flex-col gap-4">
                <div className="bg-secondary/50 p-4 rounded-sm border border-border text-left">
                  <div className="font-mono text-[10px] uppercase text-muted-foreground mb-1">Claimed By</div>
                  <div className="font-bold text-primary truncate">{bounty.claimedBy}</div>
                </div>

                <Dialog open={submitOpen} onOpenChange={setSubmitOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="w-full h-14 font-bold rounded-sm text-lg skew-x-[-10deg] border-2 border-primary text-primary hover:bg-primary hover:text-primary-foreground shadow-[4px_4px_0_0_hsl(43,96%,56%)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_0_hsl(43,96%,56%)] transition-all">
                      <div className="skew-x-[10deg]">Submit Work</div>
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-lg rounded-sm border-2 border-border shadow-[8px_8px_0_0_hsl(0,0%,15%)]">
                    <DialogHeader>
                      <DialogTitle className="uppercase tracking-tight text-2xl font-bold">Submit Work</DialogTitle>
                      <DialogDescription className="font-mono text-xs uppercase">
                        Provide proof of completion for review.
                      </DialogDescription>
                    </DialogHeader>
                    <Form {...submitForm}>
                      <form onSubmit={submitForm.handleSubmit(onSubmitWork)} className="space-y-6 pt-4">
                        <FormField
                          control={submitForm.control}
                          name="submittedBy"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="font-mono uppercase text-xs">Your Name / Handle</FormLabel>
                              <FormControl>
                                <Input placeholder="Must match claimer handle" className="rounded-sm border-2" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={submitForm.control}
                          name="url"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="font-mono uppercase text-xs">Proof URL (Optional)</FormLabel>
                              <FormControl>
                                <Input placeholder="https://github.com/..." className="rounded-sm border-2" {...field} />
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
                              <FormLabel className="font-mono uppercase text-xs">Submission Notes</FormLabel>
                              <FormControl>
                                <Textarea placeholder="Explain what you built..." className="rounded-sm border-2 min-h-[100px]" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <Button type="submit" className="w-full font-bold rounded-sm h-12 uppercase tracking-widest" disabled={createSubmission.isPending}>
                          {createSubmission.isPending ? "Submitting..." : "Send for Review"}
                        </Button>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              </div>
            )}

            {bounty.status === 'completed' && (
              <div className="w-full bg-primary/20 text-primary border-2 border-primary font-bold p-4 rounded-sm uppercase tracking-widest flex items-center justify-center gap-2">
                <CheckCircle className="h-5 w-5" /> Completed
              </div>
            )}

            {bounty.status === 'expired' && (
              <div className="w-full bg-destructive/20 text-destructive border-2 border-destructive font-bold p-4 rounded-sm uppercase tracking-widest flex items-center justify-center gap-2">
                <XCircle className="h-5 w-5" /> Expired
              </div>
            )}
          </div>

          {/* Judgment Panel */}
          <JudgmentPanel bounty={{
            title: bounty.title,
            description: bounty.description,
            category: bounty.category,
            reward: bounty.reward,
            currency: bounty.currency,
            repoUrl: bounty.repoUrl,
          }} />
        </div>
      </div>
    </div>
  );
};
