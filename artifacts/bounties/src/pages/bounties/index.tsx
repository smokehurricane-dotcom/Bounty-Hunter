import { useState } from "react";
import { useListBounties } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Search, Filter, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ListBountiesStatus } from "@workspace/api-zod/src/generated/types/listBountiesStatus";

export const BountiesList = () => {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ListBountiesStatus | "all">("open");
  const [category, setCategory] = useState<string>("all");

  const { data: bounties, isLoading } = useListBounties({
    search: search || undefined,
    status: status === "all" ? undefined : status as ListBountiesStatus,
    category: category === "all" ? undefined : category,
  });

  return (
    <div className="container mx-auto px-4 md:px-8 py-8 flex flex-col gap-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold tracking-tight uppercase">Bounties Board</h1>
          <p className="text-muted-foreground mt-2 font-mono text-sm uppercase">Active trading floor for high-value tasks</p>
        </div>
        <Link href="/bounties/new">
          <Button className="font-bold rounded-sm h-10 px-6 skew-x-[-10deg] shadow-[4px_4px_0_0_hsl(0,0%,15%)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_0_hsl(0,0%,15%)] transition-all w-full md:w-auto">
            <div className="skew-x-[10deg] flex items-center gap-2">
              <Plus className="h-4 w-4" />
              <span>Post Bounty</span>
            </div>
          </Button>
        </Link>
      </div>

      <div className="flex flex-col md:flex-row gap-4 bg-card p-4 rounded-sm border-2 border-border shadow-[4px_4px_0_0_hsl(0,0%,15%)]">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search bounties..." 
            className="pl-9 rounded-sm border-border bg-background h-10 font-mono text-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-4">
          <Select value={status} onValueChange={(v) => setStatus(v as ListBountiesStatus | "all")}>
            <SelectTrigger className="w-[140px] rounded-sm border-border font-mono text-xs uppercase">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="open">Open</SelectItem>
              <SelectItem value="claimed">Claimed</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="expired">Expired</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-[160px] rounded-sm border-border font-mono text-xs uppercase">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="engineering">Engineering</SelectItem>
              <SelectItem value="design">Design</SelectItem>
              <SelectItem value="writing">Writing</SelectItem>
              <SelectItem value="marketing">Marketing</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-[120px] w-full rounded-sm" />
          ))
        ) : bounties?.length ? (
          bounties.map((bounty) => (
            <Link key={bounty.id} href={`/bounties/${bounty.id}`}>
              <Card className="group relative overflow-hidden rounded-sm border-2 border-border bg-card hover:border-primary/50 transition-colors cursor-pointer flex flex-col md:flex-row md:items-center p-0">
                <div className="flex-1 p-6 flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="rounded-sm font-mono text-[10px] uppercase bg-secondary/50">
                      {bounty.category}
                    </Badge>
                    <div className="font-mono text-xs uppercase text-muted-foreground flex items-center gap-1.5">
                      <div className={`w-2 h-2 rounded-full ${bounty.status === 'open' ? 'bg-green-500' : bounty.status === 'claimed' ? 'bg-yellow-500' : 'bg-muted'}`} />
                      {bounty.status}
                    </div>
                  </div>
                  <h3 className="text-xl font-bold group-hover:text-primary transition-colors line-clamp-1">
                    {bounty.title}
                  </h3>
                  <p className="text-sm text-muted-foreground line-clamp-1">
                    {bounty.description}
                  </p>
                </div>
                
                <div className="border-t-2 md:border-t-0 md:border-l-2 border-border p-6 bg-secondary/20 md:w-[240px] flex flex-col justify-center items-end text-right gap-1 shrink-0">
                  <div className="text-xs font-mono uppercase text-muted-foreground">Reward</div>
                  <div className="text-2xl font-bold text-primary">
                    {bounty.reward} <span className="text-sm">{bounty.currency}</span>
                  </div>
                  {bounty.deadline && (
                    <div className="text-xs font-mono text-muted-foreground mt-2">
                      Due: {new Date(bounty.deadline).toLocaleDateString()}
                    </div>
                  )}
                </div>
              </Card>
            </Link>
          ))
        ) : (
          <div className="py-20 text-center border-2 border-dashed border-border rounded-sm bg-card/50">
            <Filter className="h-10 w-10 text-muted-foreground mx-auto mb-4 opacity-50" />
            <h3 className="text-lg font-bold uppercase tracking-tight">No bounties found</h3>
            <p className="text-muted-foreground font-mono text-sm mt-2">Try adjusting your filters or search terms.</p>
            <Button variant="outline" className="mt-6 rounded-sm uppercase font-bold text-xs" onClick={() => { setSearch(""); setStatus("all"); setCategory("all"); }}>
              Clear Filters
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
