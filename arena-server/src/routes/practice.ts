import express from 'express';
import { supabase } from '../config/supabase.js';
import { authenticateToken } from '../middleware/auth.js';
import { executeRateLimiter } from '../middleware/executeRateLimit.js';
import { CodeRunner } from '../services/codeRunner.js';
import { AppError, ValidationError, asyncHandler } from '../utils/errors.js';

const router = express.Router();
const runner = new CodeRunner();
const LANGUAGES = ['javascript', 'python', 'java', 'cpp'] as const;
const COLLECTION = 'everyday-india-50';
const ID_PATTERN = /^EIC-(0[1-9]|[1-4][0-9]|50)$/;

router.use(authenticateToken);

router.get('/', asyncHandler(async (_req, res) => {
    const { data, error } = await supabase.from('practice_questions')
        .select('id, position, title, difficulty, category')
        .eq('collection', COLLECTION).order('position');
    if (error) throw new AppError('Could not load practice questions', 500);
    res.json({ success: true, collection: COLLECTION, questions: data });
}));

router.get('/:id', asyncHandler(async (req, res) => {
    if (!ID_PATTERN.test(req.params.id)) throw new AppError('Question not found', 404);
    const { data, error } = await supabase.from('practice_questions')
        .select('id, position, title, difficulty, category, description, examples, constraints, hints, starter_code')
        .eq('id', req.params.id).eq('collection', COLLECTION).single();
    if (error || !data) throw new AppError('Question not found', 404);
    res.json({ success: true, question: data });
}));

router.post('/:id/execute', executeRateLimiter, asyncHandler(async (req: any, res: any) => {
    const { code, language, visibleOnly } = req.body ?? {};
    if (!ID_PATTERN.test(req.params.id)) throw new AppError('Question not found', 404);
    if (typeof code !== 'string' || !code.trim() || code.length > 50_000) throw new ValidationError('Code must be 1–50,000 characters');
    if (!LANGUAGES.includes(language)) throw new ValidationError('Unsupported language');
    if (typeof visibleOnly !== 'boolean') throw new ValidationError('visibleOnly must be a boolean');
    const { data: question, error: qErr } = await supabase.from('practice_questions')
        .select('starter_code').eq('id', req.params.id).eq('collection', COLLECTION).single();
    if (qErr || !question) throw new AppError('Question not found', 404);
    const starterCode = question.starter_code?.[language];
    if (!starterCode) throw new AppError('Starter code unavailable', 500);
    let query = supabase.from('practice_test_cases')
        .select('id, input, expected_output, is_hidden')
        .eq('question_id', req.params.id).order('position');
    if (visibleOnly) query = query.eq('is_hidden', false);
    const { data: cases, error: tcErr } = await query;
    if (tcErr || !cases?.length) throw new AppError('Test cases unavailable', 500);
    const results = await runner.execute({
        code, language, starterCode,
        testCases: cases.map((tc) => ({
            id: tc.id, input: tc.input, expectedOutput: tc.expected_output, isHidden: tc.is_hidden,
        })),
    });
    if (!visibleOnly) {
        const { error: saveErr } = await supabase.from('practice_submissions').insert({
            user_id: req.user.userId, question_id: req.params.id, language,
            passed: results.passed, total_tests: results.totalTests,
        });
        if (saveErr) throw new AppError('Could not save submission', 500);
    }
    res.json({ success: true, results });
}));

export default router;
