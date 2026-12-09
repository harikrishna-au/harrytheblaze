import express from 'express';
import { supabase } from '../config/supabase.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

const toApi = (tc: any) => ({
    id: tc.id,
    questionId: tc.question_id,
    input: tc.input,
    output: tc.expected_output,
    isHidden: tc.is_hidden,
});

// Visible test cases for a question. Hidden ones (the answer key) are never returned here, to anyone.
router.get('/:questionId', authenticateToken, asyncHandler(async (req: any, res: any) => {
    const { questionId } = req.params;
    const { data, error } = await supabase
        .from('test_cases')
        .select('*')
        .eq('question_id', questionId)
        .eq('is_hidden', false)
        .order('id', { ascending: true });

    if (error) throw new AppError(error.message, 500);
    res.json({ success: true, testCases: (data || []).map(toApi) });
}));

// Every test case, hidden included. Admin only, and the admin key is only ever checked by requireAdmin
// (which rate-limits guesses), never on a public route.
router.get('/:questionId/all', requireAdmin, asyncHandler(async (req: any, res: any) => {
    const { questionId } = req.params;
    const { data, error } = await supabase
        .from('test_cases')
        .select('*')
        .eq('question_id', questionId)
        .order('is_hidden', { ascending: true });

    if (error) throw new AppError(error.message, 500);
    res.json({ success: true, testCases: (data || []).map(toApi) });
}));

// Add test cases
router.post('/:questionId', requireAdmin, asyncHandler(async (req: any, res: any) => {
    const { questionId } = req.params;
    const { testCases } = req.body;

    // validation
    if (!Array.isArray(testCases)) {
        throw new AppError('testCases must be an array', 400);
    }

    const testCasesToInsert = testCases.map(tc => ({
        question_id: questionId,
        input: tc.input,
        expected_output: tc.output, // DB uses expected_output
        is_hidden: false // Default
    }));

    const { error } = await supabase
        .from('test_cases')
        .insert(testCasesToInsert);

    if (error) throw new AppError(error.message, 500);

    res.json({ success: true });
}));

export default router;
