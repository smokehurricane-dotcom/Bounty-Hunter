import { Router, type IRouter } from "express";
import healthRouter from "./health";
import bountiesRouter from "./bounties";
import statsRouter from "./stats";

const router: IRouter = Router();

router.use(healthRouter);
router.use(bountiesRouter);
router.use(statsRouter);

export default router;
