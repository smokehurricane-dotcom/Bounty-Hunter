import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useCreateBounty } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { getListBountiesQueryKey } from "@workspace/api-client-react";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Github } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters"),
  description: z.string().min(20, "Description must be at least 20 characters"),
  reward: z.coerce.number().min(1, "Reward must be greater than 0"),
  currency: z.string().min(1, "Currency is required"),
  category: z.string().min(1, "Category is required"),
  deadline: z.string().optional(),
  repoUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
});

type FormValues = z.infer<typeof formSchema>;

export const BountyNew = () => {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createBounty = useCreateBounty();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      reward: 100,
      currency: "USD",
      category: "engineering",
      deadline: "",
      repoUrl: "",
    },
  });

  const onSubmit = (values: FormValues) => {
    createBounty.mutate({
      data: {
        title: values.title,
        description: values.description,
        reward: values.reward,
        currency: values.currency,
        category: values.category,
        deadline: values.deadline || null,
        repoUrl: values.repoUrl || null,
      }
    }, {
      onSuccess: (data) => {
        toast({
          title: "Bounty Posted",
          description: "Your bounty has been successfully posted to the board.",
        });
        queryClient.invalidateQueries({ queryKey: getListBountiesQueryKey() });
        setLocation(`/bounties/${data.id}`);
      },
      onError: () => {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to post bounty. Please try again.",
        });
      }
    });
  };

  return (
    <div className="container mx-auto px-4 md:px-8 py-8 max-w-3xl">
      <Button 
        variant="ghost" 
        className="mb-6 font-mono text-xs uppercase rounded-sm"
        onClick={() => setLocation("/bounties")}
      >
        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Board
      </Button>

      <Card className="rounded-sm border-2 border-border shadow-[8px_8px_0_0_hsl(0,0%,15%)] bg-card">
        <CardHeader className="border-b-2 border-border bg-secondary/30 pb-6">
          <CardTitle className="text-3xl font-bold uppercase tracking-tight">Post New Bounty</CardTitle>
          <CardDescription className="font-mono text-sm uppercase text-muted-foreground mt-2">
            Create a new task and set a reward
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-8">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-mono uppercase text-xs">Bounty Title</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Build a landing page for Web3 project" className="rounded-sm border-2 focus-visible:ring-primary h-12" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-mono uppercase text-xs">Detailed Description</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Describe the task, requirements, and acceptance criteria..." 
                        className="min-h-[200px] rounded-sm border-2 focus-visible:ring-primary resize-y" 
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="reward"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-mono uppercase text-xs">Reward Amount</FormLabel>
                      <FormControl>
                        <Input type="number" className="rounded-sm border-2 focus-visible:ring-primary font-mono text-lg h-12" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="currency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-mono uppercase text-xs">Currency</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="rounded-sm border-2 h-12">
                            <SelectValue placeholder="Select currency" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="USD">USD ($)</SelectItem>
                          <SelectItem value="EUR">EUR (€)</SelectItem>
                          <SelectItem value="USDC">USDC</SelectItem>
                          <SelectItem value="ETH">ETH</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-mono uppercase text-xs">Category</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="rounded-sm border-2 h-12">
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="engineering">Engineering</SelectItem>
                          <SelectItem value="design">Design</SelectItem>
                          <SelectItem value="writing">Writing</SelectItem>
                          <SelectItem value="marketing">Marketing</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="deadline"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-mono uppercase text-xs">Deadline (Optional)</FormLabel>
                      <FormControl>
                        <Input type="date" className="rounded-sm border-2 focus-visible:ring-primary h-12" {...field} value={field.value || ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="repoUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-mono uppercase text-xs flex items-center gap-2">
                      <Github className="h-3.5 w-3.5" /> Code / Repo URL (Optional)
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="https://github.com/org/repo/blob/main/src/broken-file.ts"
                        className="rounded-sm border-2 focus-visible:ring-primary h-12 font-mono text-sm"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="pt-6 border-t-2 border-border mt-8 flex justify-end">
                <Button 
                  type="submit" 
                  disabled={createBounty.isPending}
                  className="font-bold rounded-sm h-12 px-8 skew-x-[-10deg] shadow-[4px_4px_0_0_hsl(0,0%,15%)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_0_hsl(0,0%,15%)] transition-all text-lg"
                >
                  <div className="skew-x-[10deg]">
                    {createBounty.isPending ? "Posting..." : "Post Bounty"}
                  </div>
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
};
