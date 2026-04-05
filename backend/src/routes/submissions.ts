import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import prisma from '../prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { executePython } from '../services/codeExecutor';

const router = Router();

// POST /api/submissions — student submits code
router.post(
  '/',
  [
    body('code').isString().isLength({ min: 1 }).withMessage('Код не может быть пустым'),
    body('assignmentId').isUUID().withMessage('assignmentId обязателен'),
  ],
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({ errors: errors.array() });
        return;
      }

      const studentToken = req.headers['x-student-token'] as string;
      if (!studentToken) {
        res.status(401).json({ error: 'Токен студента не предоставлен' });
        return;
      }

      const { code, assignmentId, runCode } = req.body;

      const studentSession = await prisma.studentSession.findUnique({
        where: { token: studentToken },
      });

      if (!studentSession) {
        res.status(401).json({ error: 'Неверный токен студента' });
        return;
      }

      // Verify the assignment is part of the student's session
      const sessionAssignment = await prisma.sessionAssignment.findFirst({
        where: {
          sessionId: studentSession.sessionId,
          assignmentId,
        },
      });

      if (!sessionAssignment) {
        res.status(404).json({ error: 'Задание не найдено в этой сессии' });
        return;
      }

      // Get assignment details for code execution
      const assignment = await prisma.assignment.findUnique({
        where: { id: assignmentId },
      });

      // Optionally execute code via Piston
      let output: string | null = null;
      let passed: boolean | null = null;

      if (runCode === true && assignment) {
        const { output: execOutput, error } = await executePython(
          code,
          assignment.testInput || undefined
        );

        if (error) {
          output = error;
        } else {
          output = execOutput;
        }

        if (assignment.expectedOutput) {
          passed = output.trim() === assignment.expectedOutput.trim();
        }
      }

      // Calculate version per student-session-assignment combination
      const existingSubmissions = await prisma.submission.count({
        where: {
          studentSessionId: studentSession.id,
          assignmentId,
        },
      });

      const version = existingSubmissions + 1;

      const submission = await prisma.submission.create({
        data: {
          studentSessionId: studentSession.id,
          assignmentId,
          code,
          version,
          output: output || undefined,
          passed,
        },
      });

      res.status(201).json({ submission });
    } catch (err) {
      console.error('[Create Submission Error]', err);
      res.status(500).json({ error: 'Не удалось создать отправку' });
    }
  }
);

// GET /api/submissions/assignment/:assignmentId — all submissions for an assignment (teacher)
router.get(
  '/assignment/:assignmentId',
  authMiddleware,
  async (req: AuthRequest, res: Response) => {
    try {
      const assignment = await prisma.assignment.findFirst({
        where: { id: req.params.assignmentId, teacherId: req.teacherId },
      });

      if (!assignment) {
        res.status(404).json({ error: 'Задание не найдено' });
        return;
      }

      const submissions = await prisma.submission.findMany({
        where: { assignmentId: req.params.assignmentId },
        include: {
          studentSession: {
            select: {
              studentName: true,
              token: true,
              session: {
                select: { slug: true },
              },
            },
          },
          assignment: {
            select: { title: true },
          },
          _count: {
            select: { cheatLogs: true },
          },
        },
        orderBy: [{ submittedAt: 'desc' }, { version: 'desc' }],
      });

      res.json({ submissions });
    } catch (err) {
      console.error('[Get Submissions Error]', err);
      res.status(500).json({ error: 'Не удалось получить отправки' });
    }
  }
);

// GET /api/submissions/session/:sessionId — submissions for a session (teacher)
router.get(
  '/session/:sessionId',
  authMiddleware,
  async (req: AuthRequest, res: Response) => {
    try {
      const session = await prisma.session.findFirst({
        where: { id: req.params.sessionId },
        include: {
          assignments: {
            include: {
              assignment: true,
            },
          },
        },
      });

      if (!session) {
        res.status(404).json({ error: 'Сессия не найдена' });
        return;
      }

      // Check ownership via assignments
      const isOwner = session.assignments.some(
        (sa) => sa.assignment.teacherId === req.teacherId
      );

      if (!isOwner) {
        res.status(404).json({ error: 'Сессия не найдена' });
        return;
      }

      const submissions = await prisma.submission.findMany({
        where: {
          studentSession: {
            sessionId: req.params.sessionId,
          },
        },
        include: {
          studentSession: {
            select: {
              studentName: true,
              token: true,
            },
          },
          assignment: {
            select: { id: true, title: true },
          },
          _count: {
            select: { cheatLogs: true },
          },
        },
        orderBy: [{ submittedAt: 'desc' }, { version: 'desc' }],
      });

      res.json({ submissions });
    } catch (err) {
      console.error('[Get Session Submissions Error]', err);
      res.status(500).json({ error: 'Не удалось получить отправки' });
    }
  }
);

// GET /api/submissions/:id — single submission detail (teacher)
router.get('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const submission = await prisma.submission.findFirst({
      where: { id: req.params.id },
      include: {
        studentSession: {
          select: {
            studentName: true,
            token: true,
            session: {
              select: { slug: true },
            },
          },
        },
        assignment: {
          select: {
            id: true,
            title: true,
            teacherId: true,
          },
        },
      },
    });

    if (!submission || submission.assignment.teacherId !== req.teacherId) {
      res.status(404).json({ error: 'Отправка не найдена' });
      return;
    }

    res.json({ submission });
  } catch (err) {
    console.error('[Get Submission Error]', err);
    res.status(500).json({ error: 'Не удалось получить отправку' });
  }
});

// PUT /api/submissions/:id/grade — teacher grades a submission
router.put(
  '/:id/grade',
  authMiddleware,
  [
    body('grade').optional().isString(),
    body('teacherComment').optional().isString(),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({ errors: errors.array() });
        return;
      }

      const submission = await prisma.submission.findFirst({
        where: { id: req.params.id },
        include: {
          assignment: {
            select: { teacherId: true },
          },
        },
      });

      if (!submission || submission.assignment.teacherId !== req.teacherId) {
        res.status(404).json({ error: 'Отправка не найдена' });
        return;
      }

      const { grade, teacherComment } = req.body;

      const updated = await prisma.submission.update({
        where: { id: req.params.id },
        data: {
          ...(grade !== undefined && { grade }),
          ...(teacherComment !== undefined && { teacherComment }),
        },
      });

      res.json({ submission: updated });
    } catch (err) {
      console.error('[Grade Submission Error]', err);
      res.status(500).json({ error: 'Не удалось оценить отправку' });
    }
  }
);

export default router;
