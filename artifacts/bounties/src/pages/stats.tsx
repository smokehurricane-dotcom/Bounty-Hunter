import { useGetStats } from "@workspace/api-client-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Cell } from "recharts";
import { Trophy, Target, CheckCircle2, DollarSign } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export const Stats = () => {
  const { data: stats, isLoading } = useGetStats();

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 md:px-8 py-12">
        <Skeleton className="h-[60px] w-[300px] mb-12 rounded-sm" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[140px] w-full rounded-sm" />
          ))}
        </div>
        <Skeleton className="h-[400px] w-full rounded-sm" />
      </div>
    );
  }

  if (!stats) return null;

  // Prepare chart data
  const chartData = stats.categoryCounts.map(item => ({
    name: item.category.toUpperCase(),
    value: item.count
  })).sort((a, b) => b.value - a.value); // Sort highest first

  return (
    <div className="container mx-auto px-4 md:px-8 py-12 max-w-6xl">
      <div className="mb-12">
        <h1 className="text-4xl md:text-5xl font-bold uppercase tracking-tight">Platform Economics</h1>
        <p className="text-muted-foreground mt-4 font-mono uppercase text-sm max-w-2xl">
          Real-time metrics on the bounties network. Monitor value flows, completion rates, and categorical distribution.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        <Card className="rounded-sm border-2 border-border shadow-[4px_4px_0_0_hsl(0,0%,15%)] bg-card overflow-hidden relative">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <DollarSign className="w-24 h-24" />
          </div>
          <CardHeader className="pb-2 relative z-10">
            <CardTitle className="text-xs font-mono uppercase text-muted-foreground">Total Capital Posted</CardTitle>
          </CardHeader>
          <CardContent className="relative z-10">
            <div className="text-4xl font-bold text-primary">${stats.totalRewardPosted.toLocaleString()}</div>
          </CardContent>
        </Card>

        <Card className="rounded-sm border-2 border-border shadow-[4px_4px_0_0_hsl(0,0%,15%)] bg-card overflow-hidden relative">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <Trophy className="w-24 h-24" />
          </div>
          <CardHeader className="pb-2 relative z-10">
            <CardTitle className="text-xs font-mono uppercase text-muted-foreground">Capital Distributed</CardTitle>
          </CardHeader>
          <CardContent className="relative z-10">
            <div className="text-4xl font-bold text-foreground">${stats.totalRewardPaid.toLocaleString()}</div>
          </CardContent>
        </Card>

        <Card className="rounded-sm border-2 border-border shadow-[4px_4px_0_0_hsl(0,0%,15%)] bg-card overflow-hidden relative">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <Target className="w-24 h-24" />
          </div>
          <CardHeader className="pb-2 relative z-10">
            <CardTitle className="text-xs font-mono uppercase text-muted-foreground">Total Tasks Created</CardTitle>
          </CardHeader>
          <CardContent className="relative z-10">
            <div className="text-4xl font-bold text-foreground">{stats.totalBounties.toLocaleString()}</div>
          </CardContent>
        </Card>

        <Card className="rounded-sm border-2 border-border shadow-[4px_4px_0_0_hsl(0,0%,15%)] bg-card overflow-hidden relative">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <CheckCircle2 className="w-24 h-24" />
          </div>
          <CardHeader className="pb-2 relative z-10">
            <CardTitle className="text-xs font-mono uppercase text-muted-foreground">Tasks Conquered</CardTitle>
          </CardHeader>
          <CardContent className="relative z-10">
            <div className="text-4xl font-bold text-foreground">{stats.completedBounties.toLocaleString()}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-sm border-2 border-border shadow-[8px_8px_0_0_hsl(0,0%,15%)] bg-card">
        <CardHeader className="border-b-2 border-border bg-secondary/30 pb-6">
          <CardTitle className="text-2xl font-bold uppercase tracking-tight">Categorical Distribution</CardTitle>
          <CardDescription className="font-mono text-xs uppercase text-muted-foreground mt-2">
            Volume of tasks posted across disciplines
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-8">
          <div className="h-[400px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis 
                  dataKey="name" 
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12, fontFamily: 'monospace' }}
                  tickMargin={15}
                  axisLine={{ stroke: 'hsl(var(--border))', strokeWidth: 2 }}
                />
                <YAxis 
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12, fontFamily: 'monospace' }}
                  axisLine={{ stroke: 'hsl(var(--border))', strokeWidth: 2 }}
                  tickLine={false}
                />
                <RechartsTooltip 
                  cursor={{ fill: 'hsl(var(--secondary))' }}
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    border: '2px solid hsl(var(--border))',
                    borderRadius: '0',
                    fontFamily: 'monospace',
                    textTransform: 'uppercase',
                    fontSize: '12px'
                  }}
                  itemStyle={{ color: 'hsl(var(--primary))', fontWeight: 'bold' }}
                />
                <Bar dataKey="value" radius={[2, 2, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? 'hsl(var(--primary))' : 'hsl(var(--muted))'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
