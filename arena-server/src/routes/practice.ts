import express from "express";
import rateLimit from "express-rate-limit";
import { supabase } from "../config/supabase.js";
import { env } from "../config/env.js";
import { authenticateToken, requireAdmin } from "../middleware/auth.js";
import { executeRateLimiter } from "../middleware/executeRateLimit.js";
import { CodeRunner } from "../services/codeRunner.js";
import { Judge0Runner } from "../services/judge0Runner.js";
import { AppError, ValidationError, asyncHandler } from "../utils/errors.js";

const router = express.Router();
const runner = new CodeRunner();
const LANGUAGES = ["javascript", "python", "java", "cpp"] as const;
const COLLECTION = "everyday-india-50";
const ID_PATTERN = /^EIC-(0[1-9]|[1-4][0-9]|50)$/;
const diagnosticLimiter = rateLimit({
  windowMs: 5 * 60_000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
});

// The admin can test the deployed provider without exposing its key or consuming a student's submission.
router.post(
  "/admin/diagnostic",
  diagnosticLimiter,
  requireAdmin,
  asyncHandler(async (_req, res) => {
    if (env.EXECUTION_MODE !== "judge0")
      throw new AppError("Code execution is not configured on this server.", 503);
    const started = Date.now();
    const result = await new Judge0Runner().run("javascript", 'console.log("JUDGE0_READY")');
    if (result.status?.id !== 3 || result.stdout?.trim() !== "JUDGE0_READY")
      throw new AppError("Code execution did not pass the live check.", 503);
    res.json({ ready: true, checkedAt: new Date().toISOString(), latencyMs: Date.now() - started });
  }),
);

router.use(authenticateToken);

router.get(
  "/",
  asyncHandler(async (req: any, res) => {
    const [questions, progress] = await Promise.all([
      supabase
        .from("practice_questions")
        .select("id, position, title, difficulty, category")
        .eq("collection", COLLECTION)
        .order("position"),
      supabase
        .from("practice_progress")
        .select("question_id, attempts, solved, last_submitted_at")
        .eq("user_id", req.user.userId),
    ]);
    if (questions.error || progress.error)
      throw new AppError("Could not load practice questions", 500);
    res.json({
      success: true,
      collection: COLLECTION,
      questions: questions.data,
      progress: progress.data,
    });
  }),
);

router.get(
  "/:id",
  asyncHandler(async (req: any, res) => {
    if (!ID_PATTERN.test(req.params.id)) throw new AppError("Question not found", 404);
    const [question, progress] = await Promise.all([
      supabase
        .from("practice_questions")
        .select(
          "id, position, title, difficulty, category, description, examples, constraints, hints, starter_code",
        )
        .eq("id", req.params.id)
        .eq("collection", COLLECTION)
        .single(),
      supabase
        .from("practice_progress")
        .select("question_id, attempts, solved, last_submitted_at")
        .eq("user_id", req.user.userId)
        .eq("question_id", req.params.id)
        .maybeSingle(),
    ]);
    if (question.error || !question.data) throw new AppError("Question not found", 404);
    if (progress.error) throw new AppError("Could not load practice progress", 500);
    res.json({ success: true, question: question.data, progress: progress.data });
  }),
);

router.get(
  "/:id/submissions",
  asyncHandler(async (req: any, res) => {
    if (!ID_PATTERN.test(req.params.id)) throw new AppError("Question not found", 404);
    const { data, error } = await supabase
      .from("practice_submissions")
      .select("id, language, passed, total_tests, source_code, submitted_at")
      .eq("user_id", req.user.userId)
      .eq("question_id", req.params.id)
      .order("submitted_at", { ascending: false })
      .limit(20);
    if (error) throw new AppError("Could not load submissions", 500);
    res.json({ success: true, submissions: data });
  }),
);

router.post(
  "/:id/execute",
  executeRateLimiter,
  asyncHandler(async (req: any, res: any) => {
    const { code, language, visibleOnly } = req.body ?? {};
    if (!ID_PATTERN.test(req.params.id)) throw new AppError("Question not found", 404);
    if (typeof code !== "string" || !code.trim() || code.length > 50_000)
      throw new ValidationError("Code must be 1–50,000 characters");
    if (!LANGUAGES.includes(language)) throw new ValidationError("Unsupported language");
    if (typeof visibleOnly !== "boolean")
      throw new ValidationError("visibleOnly must be a boolean");
    const { data: question, error: qErr } = await supabase
      .from("practice_questions")
      .select("starter_code")
      .eq("id", req.params.id)
      .eq("collection", COLLECTION)
      .single();
    if (qErr || !question) throw new AppError("Question not found", 404);
    const starterCode = question.starter_code?.[language];
    if (!starterCode) throw new AppError("Starter code unavailable", 500);
    let query = supabase
      .from("practice_test_cases")
      .select("id, input, expected_output, is_hidden")
      .eq("question_id", req.params.id)
      .order("position");
    if (visibleOnly) query = query.eq("is_hidden", false);
    const { data: cases, error: tcErr } = await query;
    if (tcErr || !cases?.length) throw new AppError("Test cases unavailable", 500);
    const results = await runner.execute({
      code,
      language,
      starterCode,
      testCases: cases.map((tc) => ({
        id: tc.id,
        input: tc.input,
        expectedOutput: tc.expected_output,
        isHidden: tc.is_hidden,
      })),
    });
    if (!visibleOnly) {
      const { error: saveErr } = await supabase.from("practice_submissions").insert({
        user_id: req.user.userId,
        question_id: req.params.id,
        language,
        passed: results.passed,
        total_tests: results.totalTests,
        source_code: code,
      });
      if (saveErr) throw new AppError("Could not save submission", 500);
      const { data: progress, error: progressErr } = await supabase
        .from("practice_progress")
        .select("question_id, attempts, solved, last_submitted_at")
        .eq("user_id", req.user.userId)
        .eq("question_id", req.params.id)
        .single();
      if (progressErr) throw new AppError("Could not load practice progress", 500);
      return res.json({ success: true, results, progress });
    }
    res.json({ success: true, results });
  }),
);

export default router;
