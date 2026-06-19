import { useGetStats, useListFeaturedBounties } from "@workspace/api-client-react";
import { Link } from "wouter";
import { ArrowRight, Trophy, Target, CircleDashed, CheckCircle2, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export const Home = () => {
  const { data: stats, isLoading: statsLoading } = useGetStats();
  const { data: featuredBounties, isLoading: bountiesLoading } = useListFeaturedBounties();

  return (
    <div className="container mx-auto px-4 md:px-8 py-8 md:py-12 flex flex-col gap-12">
      
      {/* Hero Section */}
      <section className="flex flex-col gap-6 py-12 md:py-20 max-w-4xl">
        <div className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-sm font-medium text-primary w-fit">
          <TrendingUp className="mr-2 h-4 w-4" />
          The high-stakes task marketplace
        </div>
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-foreground uppercase">
          Find Bounties.<br/>
          <span className="text-primary">Collect Rewards.</span>
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl">
          A direct, transactional, and rewarding marketplace. Every bounty is a challenge waiting to be conquered. Step onto the trading floor of tasks.
        </p>
        <div className="flex flex-wrap gap-4 mt-4">
          <Link href="/bounties">
            <Button size="lg" className="font-bold rounded-sm h-12 px-8 skew-x-[-10deg] shadow-[4px_4px_0_0_hsl(0,0%,15%)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_0_hsl(0,0%,15%)] transition-all">
              <div className="skew-x-[10deg] flex items-center gap-2">
                <Target className="h-5 w-5" />
                <span>Explore Bounties</span>
              </div>
            </Button>
          </Link>
          <Link href="/bounties/new">
            <Button size="lg" variant="outline" className="font-bold rounded-sm h-12 px-8 skew-x-[-10deg] border-2 border-border shadow-[4px_4px_0_0_hsl(0,0%,15%)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_0_hsl(0,0%,15%)] transition-all">
              <div className="skew-x-[10deg] flex items-center gap-2">
                <span>Post a Task</span>
              </div>
            </Button>
          </Link>
        </div>
      </section>

      {/* Stats Overview */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {statsLoading ? (
          <>
            <Skeleton className="h-[140px] w-full rounded-sm" />
            <Skeleton className="h-[140px] w-full rounded-sm" />
            <Skeleton className="h-[140px] w-full rounded-sm" />
          </>
        ) : stats ? (
          <>
            <Card className="rounded-sm border-2 border-border shadow-[4px_4px_0_0_hsl(0,0%,15%)] bg-card">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Value Posted</CardTitle>
                <Trophy className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-foreground">${stats.totalRewardPosted.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground mt-1">Across all open & completed tasks</p>
              </CardContent>
            </Card>
            
            <Card className="rounded-sm border-2 border-border shadow-[4px_4px_0_0_hsl(0,0%,15%)] bg-card">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Active Bounties</CardTitle>
                <CircleDashed className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-foreground">{stats.openBounties.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground mt-1">Waiting to be claimed</p>
              </CardContent>
            </Card>

            <Card className="rounded-sm border-2 border-border shadow-[4px_4px_0_0_hsl(0,0%,15%)] bg-card">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Tasks Conquered</CardTitle>
                <CheckCircle2 className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-foreground">{stats.completedBounties.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground mt-1">Successfully delivered</p>
              </CardContent>
            </Card>
          </>
        ) : null}
      </section>

      {/* Featured Bounties */}
      <section className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold uppercase tracking-tight">Featured Opportunities</h2>
          <Link href="/bounties" className="text-primary hover:underline font-medium flex items-center gap-1 text-sm uppercase">
            View All <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {bountiesLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[200px] w-full rounded-sm" />
            ))
          ) : featuredBounties?.length ? (
            featuredBounties.slice(0, 4).map((bounty) => (
              <Link key={bounty.id} href={`/bounties/${bounty.id}`}>
                <Card className="group relative overflow-hidden rounded-sm border-2 border-border bg-card shadow-[4px_4px_0_0_hsl(0,0%,15%)] hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[6px_6px_0_0_hsl(43,96%,56%)] transition-all cursor-pointer h-full flex flex-col">
                  <div className="absolute top-0 right-0 p-4 font-mono font-bold text-2xl text-foreground/10 group-hover:text-primary/20 transition-colors">
                    #{bounty.id}
                  </div>
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start gap-4">
                      <div className="space-y-1.5">
                        <Badge variant="outline" className="rounded-sm font-mono text-xs uppercase bg-secondary/50">
                          {bounty.category}
                        </Badge>
                        <CardTitle className="text-xl group-hover:text-primary transition-colors line-clamp-1">{bounty.title}</CardTitle>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-2xl font-bold text-primary">
                          {bounty.reward} {bounty.currency}
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 flex flex-col justify-between gap-4">
                    <CardDescription className="line-clamp-2 text-sm">
                      {bounty.description}
                    </CardDescription>
                    <div className="flex items-center gap-4 text-xs font-mono text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <div className={`w-2 h-2 rounded-full ${bounty.status === 'open' ? 'bg-green-500' : 'bg-yellow-500'}`} />
                        <span className="uppercase">{bounty.status}</span>
                      </div>
                      {bounty.deadline && (
                        <div>
                          Due: {new Date(bounty.deadline).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))
          ) : (
            <div className="col-span-full py-12 text-center border-2 border-dashed border-border rounded-sm bg-card/50">
              <p className="text-muted-foreground uppercase font-mono">No open bounties at the moment.</p>
            </div>
          )}
        </div>
      </section>

    </div>
  );
};
