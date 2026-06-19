import { Router } from "express";
import { db, bountiesTable, submissionsTable } from "@workspace/db";
import { eq, ilike, or, sql, desc } from "drizzle-orm";
import {
  ListBountiesQueryParams,
  CreateBountyBody,
  GetBountyParams,
  UpdateBountyParams,
  UpdateBountyBody,
  DeleteBountyParams,
  ClaimBountyParams,
  ClaimBountyBody,
  ListSubmissionsParams,
  CreateSubmissionParams,
  CreateSubmissionBody,
  ReviewSubmissionParams,
  ReviewSubmissionBody,
} from "@workspace/api-zod";

const router = Router();

function formatBounty(b: typeof bountiesTable.$inferSelect, submissionCount = 0) {
  return {
    id: b.id,
    title: b.title,
    description: b.description,
    reward: Number(b.reward),
    currency: b.currency,
    status: b.status,
    category: b.category,
    claimedBy: b.claimedBy ?? null,
    deadline: b.deadline ?? null,
    repoUrl: b.repoUrl ?? null,
    submissionCount,
    createdAt: b.createdAt.toISOString(),
    updatedAt: b.updatedAt.toISOString(),
  };
}

function formatSubmission(s: typeof submissionsTable.$inferSelect) {
  return {
    id: s.id,
    bountyId: s.bountyId,
    submittedBy: s.submittedBy,
    content: s.content,
    url: s.url ?? null,
    status: s.status,
    reviewNote: s.reviewNote ?? null,
    createdAt: s.createdAt.toISOString(),
  };
}

// GET /bounties
router.get("/bounties", async (req, res) => {
  const parsed = ListBountiesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }
  const { status, category, search } = parsed.data;

  let query = db.select().from(bountiesTable).$dynamic();

  const conditions = [];
  if (status) conditions.push(eq(bountiesTable.status, status));
  if (category) conditions.push(eq(bountiesTable.category, category));
  if (search) {
    conditions.push(
      or(
        ilike(bountiesTable.title, `%${search}%`),
        ilike(bountiesTable.description, `%${search}%`)
      )!
    );
  }

  if (conditions.length > 0) {
    const { and } = await import("drizzle-orm");
    query = query.where(and(...conditions));
  }

  const bounties = await query.orderBy(desc(bountiesTable.createdAt));

  const counts = await db
    .select({ bountyId: submissionsTable.bountyId, count: sql<number>`count(*)::int` })
    .from(submissionsTable)
    .groupBy(submissionsTable.bountyId);

  const countMap = Object.fromEntries(counts.map((c) => [c.bountyId, c.count]));

  res.json(bounties.map((b) => formatBounty(b, countMap[b.id] ?? 0)));
});

// POST /bounties
router.post("/bounties", async (req, res) => {
  const parsed = CreateBountyBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body", details: parsed.error.issues });
    return;
  }
  const data = parsed.data;
  const [bounty] = await db
    .insert(bountiesTable)
    .values({
      title: data.title,
      description: data.description,
      reward: String(data.reward),
      currency: data.currency ?? "USD",
      category: data.category,
      deadline: data.deadline ?? null,
      repoUrl: data.repoUrl ?? null,
      status: "open",
    })
    .returning();
  res.status(201).json(formatBounty(bounty!, 0));
});

// GET /bounties/featured
router.get("/bounties/featured", async (_req, res) => {
  const bounties = await db
    .select()
    .from(bountiesTable)
    .where(eq(bountiesTable.status, "open"))
    .orderBy(desc(bountiesTable.reward))
    .limit(6);

  res.json(bounties.map((b) => formatBounty(b, 0)));
});

// GET /bounties/:id
router.get("/bounties/:id", async (req, res) => {
  const parsed = GetBountyParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [bounty] = await db
    .select()
    .from(bountiesTable)
    .where(eq(bountiesTable.id, parsed.data.id));

  if (!bounty) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(submissionsTable)
    .where(eq(submissionsTable.bountyId, bounty.id));

  res.json(formatBounty(bounty, countRow?.count ?? 0));
});

// PATCH /bounties/:id
router.patch("/bounties/:id", async (req, res) => {
  const paramsParsed = UpdateBountyParams.safeParse({ id: Number(req.params.id) });
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const bodyParsed = UpdateBountyBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: "Invalid body", details: bodyParsed.error.issues });
    return;
  }

  const [existing] = await db
    .select()
    .from(bountiesTable)
    .where(eq(bountiesTable.id, paramsParsed.data.id));

  if (!existing) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  const data = bodyParsed.data;
  const updateData: Partial<typeof bountiesTable.$inferInsert> & { updatedAt: Date } = {
    updatedAt: new Date(),
  };

  if (data.title !== undefined) updateData.title = data.title;
  if (data.description !== undefined) updateData.description = data.description;
  if (data.reward !== undefined) updateData.reward = String(data.reward);
  if (data.category !== undefined) updateData.category = data.category;
  if (data.deadline !== undefined) updateData.deadline = data.deadline;
  if (data.repoUrl !== undefined) updateData.repoUrl = data.repoUrl;
  if (data.status !== undefined) updateData.status = data.status;

  const [updated] = await db
    .update(bountiesTable)
    .set(updateData)
    .where(eq(bountiesTable.id, paramsParsed.data.id))
    .returning();

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(submissionsTable)
    .where(eq(submissionsTable.bountyId, updated!.id));

  res.json(formatBounty(updated!, countRow?.count ?? 0));
});

// DELETE /bounties/:id
router.delete("/bounties/:id", async (req, res) => {
  const parsed = DeleteBountyParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [existing] = await db
    .select()
    .from(bountiesTable)
    .where(eq(bountiesTable.id, parsed.data.id));

  if (!existing) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  await db.delete(bountiesTable).where(eq(bountiesTable.id, parsed.data.id));
  res.status(204).send();
});

// POST /bounties/:id/claim
router.post("/bounties/:id/claim", async (req, res) => {
  const paramsParsed = ClaimBountyParams.safeParse({ id: Number(req.params.id) });
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const bodyParsed = ClaimBountyBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }

  const [bounty] = await db
    .select()
    .from(bountiesTable)
    .where(eq(bountiesTable.id, paramsParsed.data.id));

  if (!bounty) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  if (bounty.status !== "open") {
    res.status(400).json({ error: "Bounty is not open" });
    return;
  }

  const [updated] = await db
    .update(bountiesTable)
    .set({ status: "claimed", claimedBy: bodyParsed.data.claimedBy, updatedAt: new Date() })
    .where(eq(bountiesTable.id, paramsParsed.data.id))
    .returning();

  res.json(formatBounty(updated!, 0));
});

// GET /bounties/:id/submissions
router.get("/bounties/:id/submissions", async (req, res) => {
  const parsed = ListSubmissionsParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const submissions = await db
    .select()
    .from(submissionsTable)
    .where(eq(submissionsTable.bountyId, parsed.data.id))
    .orderBy(desc(submissionsTable.createdAt));

  res.json(submissions.map(formatSubmission));
});

// POST /bounties/:id/submissions
router.post("/bounties/:id/submissions", async (req, res) => {
  const paramsParsed = CreateSubmissionParams.safeParse({ id: Number(req.params.id) });
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const bodyParsed = CreateSubmissionBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: "Invalid body", details: bodyParsed.error.issues });
    return;
  }

  const [bounty] = await db
    .select()
    .from(bountiesTable)
    .where(eq(bountiesTable.id, paramsParsed.data.id));

  if (!bounty) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  const [submission] = await db
    .insert(submissionsTable)
    .values({
      bountyId: paramsParsed.data.id,
      submittedBy: bodyParsed.data.submittedBy,
      content: bodyParsed.data.content,
      url: bodyParsed.data.url ?? null,
      status: "pending",
    })
    .returning();

  res.status(201).json(formatSubmission(submission!));
});

// PATCH /bounties/:id/submissions/:submissionId
router.patch("/bounties/:id/submissions/:submissionId", async (req, res) => {
  const paramsParsed = ReviewSubmissionParams.safeParse({
    id: Number(req.params.id),
    submissionId: Number(req.params.submissionId),
  });
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }

  const bodyParsed = ReviewSubmissionBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }

  const [submission] = await db
    .select()
    .from(submissionsTable)
    .where(eq(submissionsTable.id, paramsParsed.data.submissionId));

  if (!submission || submission.bountyId !== paramsParsed.data.id) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  const [updated] = await db
    .update(submissionsTable)
    .set({
      status: bodyParsed.data.status,
      reviewNote: bodyParsed.data.reviewNote ?? null,
    })
    .where(eq(submissionsTable.id, paramsParsed.data.submissionId))
    .returning();

  if (bodyParsed.data.status === "approved") {
    await db
      .update(bountiesTable)
      .set({ status: "completed", updatedAt: new Date() })
      .where(eq(bountiesTable.id, paramsParsed.data.id));
  }

  res.json(formatSubmission(updated!));
});

export default router;
