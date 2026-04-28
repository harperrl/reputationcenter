import { Router, type IRouter } from "express";
import healthRouter from "./health";
import clientsRouter from "./clients";
import trackersRouter from "./trackers";
import mentionsRouter from "./mentions";
import reviewsRouter from "./reviews";
import socialMentionsRouter from "./social_mentions";
import analyticsRouter from "./analytics";
import seedRouter from "./seed";

const router: IRouter = Router();

router.use(healthRouter);
router.use(clientsRouter);
router.use(trackersRouter);
router.use(mentionsRouter);
router.use(reviewsRouter);
router.use(socialMentionsRouter);
router.use(analyticsRouter);
router.use(seedRouter);

export default router;
