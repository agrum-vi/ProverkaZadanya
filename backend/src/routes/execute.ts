import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { executePython } from '../services/codeExecutor';

const router = Router();

// POST /api/execute — execute Python code via Piston
router.post(
  '/',
  [
    body('code').isString().withMessage('Код обязателен'),
    body('input').optional().isString(),
    body('expectedOutput').optional().isString(),
  ],
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({ errors: errors.array() });
        return;
      }

      const { code, input, expectedOutput } = req.body;

      const { output, error } = await executePython(code, input);

      let passed: boolean | null = null;
      if (expectedOutput !== undefined && expectedOutput !== null) {
        passed = output.trim() === expectedOutput.trim();
      }

      res.json({ output, error, passed });
    } catch (err) {
      console.error('[Execute Error]', err);
      res.status(500).json({ error: 'Не удалось выполнить код' });
    }
  }
);

export default router;
