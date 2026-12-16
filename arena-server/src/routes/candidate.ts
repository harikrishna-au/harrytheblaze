import express from "express";
import { supabase } from "../config/supabase.js";
import { authenticateToken, rateLimitByUser } from "../middleware/auth.js";
import { AppError, ValidationError, asyncHandler } from "../utils/errors.js";
import { fetchExternalProfileStats, validateProfileRequest } from "../services/externalProfileStats.js";
import { fetchExternalActivity, validTimeZone } from "../services/externalActivity.js";

const router = express.Router();
router.use(authenticateToken);

router.get(
  "/external-profile",
  rateLimitByUser(30, 10 * 60 * 1000),
  asyncHandler(async (req, res) => {
    const { platform, handle } = validateProfileRequest(req.query.platform, req.query.handle);
    res.json(await fetchExternalProfileStats(platform, handle));
  }),
);

// Daily activity on another coding site, for the profile's 20-week calendar.
router.get(
  "/external-activity",
  rateLimitByUser(40, 10 * 60 * 1000),
  asyncHandler(async (req, res) => {
    const { platform, handle } = validateProfileRequest(req.query.platform, req.query.handle);
    res.json(await fetchExternalActivity(platform, handle, validTimeZone(req.query.tz)));
  }),
);

router.get(
  "/state",
  asyncHandler(async (req: any, res) => {
    const { data, error } = await supabase
      .from("candidate_state")
      .select("plan, activity, updated_at")
      .eq("user_id", req.user.userId)
      .maybeSingle();
    if (error) throw new AppError("Could not load candidate progress", 500);
    res.json({ state: data });
  }),
);

router.put(
  "/state",
  asyncHandler(async (req: any, res) => {
    const { plan, activity } = req.body ?? {};
    if (plan !== null && (typeof plan !== "object" || Array.isArray(plan)))
      throw new ValidationError("Invalid plan");
    if (!activity || typeof activity !== "object" || Array.isArray(activity))
      throw new ValidationError("Invalid activity");
    if (JSON.stringify({ plan, activity }).length > 30_000)
      throw new ValidationError("Progress is too large");
    const { error } = await supabase.from("candidate_state").upsert({
      user_id: req.user.userId,
      plan,
      activity,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new AppError("Could not save candidate progress", 500);
    res.json({ success: true });
  }),
);

router.delete(
  "/state",
  asyncHandler(async (req: any, res) => {
    const { error } = await supabase
      .from("candidate_state")
      .delete()
      .eq("user_id", req.user.userId);
    if (error) throw new AppError("Could not reset candidate progress", 500);
    res.json({ success: true });
  }),
);

router.get(
  "/coding",
  asyncHandler(async (req: any, res) => {
    const { data, error } = await supabase
      .from("coding_progress")
      .select("problem_id")
      .eq("user_id", req.user.userId);
    if (error) throw new AppError("Could not load coding progress", 500);
    res.json({ ids: (data ?? []).map((row) => row.problem_id) });
  }),
);

router.put(
  "/coding/:id",
  asyncHandler(async (req: any, res) => {
    if (!/^[a-zA-Z0-9_-]{1,80}$/.test(req.params.id))
      throw new ValidationError("Invalid question id");
    const { error } = await supabase
      .from("coding_progress")
      .upsert({ user_id: req.user.userId, problem_id: req.params.id });
    if (error) throw new AppError("Could not save coding progress", 500);
    res.json({ success: true });
  }),
);

router.delete(
  "/coding/:id",
  asyncHandler(async (req: any, res) => {
    if (!/^[a-zA-Z0-9_-]{1,80}$/.test(req.params.id))
      throw new ValidationError("Invalid question id");
    const { error } = await supabase
      .from("coding_progress")
      .delete()
      .eq("user_id", req.user.userId)
      .eq("problem_id", req.params.id);
    if (error) throw new AppError("Could not reset coding progress", 500);
    res.json({ success: true });
  }),
);

export default router;
