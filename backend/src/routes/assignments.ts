import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import prisma from '../prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authMiddleware);

// GET /api/assignments — all assignments for the authenticated teacher
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const assignments = await prisma.assignment.findMany({
      where: { teacherId: req.teacherId },
      include: {
        _count: {
          select: { submissions: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ assignments });
  } catch (err) {
    console.error('[Get Assignments Error]', err);
    res.status(500).json({ error: 'Не удалось получить задания' });
  }
});

// GET /api/assignments/:id — single assignment details with submission count
router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const assignment = await prisma.assignment.findFirst({
      where: { id: req.params.id, teacherId: req.teacherId },
      include: {
        _count: {
          select: { submissions: true },
        },
      },
    });

    if (!assignment) {
      res.status(404).json({ error: 'Задание не найдено' });
      return;
    }

    res.json({ assignment });
  } catch (err) {
    console.error('[Get Assignment Error]', err);
    res.status(500).json({ error: 'Не удалось получить задание' });
  }
});

// POST /api/assignments — create assignment
router.post(
  '/',
  [
    body('title').trim().isLength({ min: 1 }).withMessage('Название обязательно'),
    body('description').trim().isLength({ min: 1 }).withMessage('Описание обязательно'),
    body('timeLimitMin').isInt({ min: 0 }).withMessage('Лимит времени должен быть числом >= 0'),
    body('expectedOutput').optional().isString(),
    body('testInput').optional().isString(),
    body('starterCode').optional().isString(),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({ errors: errors.array() });
        return;
      }

      const { title, description, starterCode, timeLimitMin, expectedOutput, testInput } =
        req.body;

      const assignment = await prisma.assignment.create({
        data: {
          title,
          description,
          starterCode: starterCode || null,
          timeLimitMin: timeLimitMin ?? 0,
          expectedOutput: expectedOutput || null,
          testInput: testInput || null,
          teacherId: req.teacherId!,
        },
      });

      res.status(201).json({ assignment });
    } catch (err) {
      console.error('[Create Assignment Error]', err);
      res.status(500).json({ error: 'Не удалось создать задание' });
    }
  }
);

// PUT /api/assignments/:id — update assignment
router.put(
  '/:id',
  [
    body('title').optional().trim().isLength({ min: 1 }),
    body('description').optional().trim().isLength({ min: 1 }),
    body('timeLimitMin').optional().isInt({ min: 0 }),
    body('expectedOutput').optional().isString(),
    body('testInput').optional().isString(),
    body('starterCode').optional().isString(),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({ errors: errors.array() });
        return;
      }

      const existing = await prisma.assignment.findFirst({
        where: { id: req.params.id, teacherId: req.teacherId },
      });

      if (!existing) {
        res.status(404).json({ error: 'Задание не найдено' });
        return;
      }

      const { title, description, starterCode, timeLimitMin, expectedOutput, testInput } =
        req.body;

      const updated = await prisma.assignment.update({
        where: { id: req.params.id },
        data: {
          ...(title !== undefined && { title }),
          ...(description !== undefined && { description }),
          ...(starterCode !== undefined && { starterCode }),
          ...(timeLimitMin !== undefined && { timeLimitMin }),
          ...(expectedOutput !== undefined && { expectedOutput }),
          ...(testInput !== undefined && { testInput }),
        },
      });

      res.json({ assignment: updated });
    } catch (err) {
      console.error('[Update Assignment Error]', err);
      res.status(500).json({ error: 'Не удалось обновить задание' });
    }
  }
);

// DELETE /api/assignments/:id — delete assignment
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.assignment.findFirst({
      where: { id: req.params.id, teacherId: req.teacherId },
    });

    if (!existing) {
      res.status(404).json({ error: 'Задание не найдено' });
      return;
    }

    await prisma.assignment.delete({ where: { id: req.params.id } });

    res.json({ message: 'Задание удалено' });
  } catch (err) {
    console.error('[Delete Assignment Error]', err);
    res.status(500).json({ error: 'Не удалось удалить задание' });
  }
});

export default router;
