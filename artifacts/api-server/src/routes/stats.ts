import { Router } from "express";
import { db, bountiesTable, submissionsTable } from "@workspace/db";
import { sql, eq } from "drizzle-orm";

const router = Router();

router.get("/stats", async (_req, res) => {
  const [totals] = await db
    .select({
      total: sql<number>`count(*)::int`,
      open: sql<number>`count(*) filter (where status = 'open')::int`,
      completed: sql<number>`count(*) filter (where status = 'completed')::int`,
      totalReward: sql<number>`coalesce(sum(reward::numeric), 0)::float`,
      paidReward: sql<number>`coalesce(sum(case when status = 'completed' then reward::numeric else 0 end), 0)::float`,
    })
    .from(bountiesTable);

  const categoryCounts = await db
    .select({
      category: bountiesTable.category,
      count: sql<number>`count(*)::int`,
    })
    .from(bountiesTable)
    .groupBy(bountiesTable.category)
    .orderBy(sql`count(*) desc`);

  res.json({
    totalBounties: totals?.total ?? 0,
    openBounties: totals?.open ?? 0,
    completedBounties: totals?.completed ?? 0,
    totalRewardPosted: totals?.totalReward ?? 0,
    totalRewardPaid: totals?.paidReward ?? 0,
    categoryCounts,
  });
});

export default router;
