import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { nanoid } from 'nanoid';
import prisma from '../prisma';

const router = Router();

// POST /api/students/join — student joins a session
router.post(
  '/join',
  [
    body('sessionSlug').trim().isLength({ min: 1 }).withMessage('Код сессии обязателен'),
    body('studentName')
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Имя должно быть от 2 до 100 символов')
      .matches(/^[a-zA-Zа-яА-ЯёЁ0-9\s\-]+$/)
      .withMessage('Имя может содержать только буквы, цифры, пробелы и дефисы'),
  ],
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({ errors: errors.array() });
        return;
      }

      const { sessionSlug, studentName } = req.body;

      const session = await prisma.session.findUnique({
        where: { slug: sessionSlug },
        include: {
          assignments: {
            include: {
              assignment: true,
            },
            orderBy: { order: 'asc' },
          },
        },
      });

      if (!session) {
        res.status(404).json({ error: 'Сессия не найдена' });
        return;
      }

      if (!session.isActive) {
        res.status(410).json({ error: 'Сессия завершена' });
        return;
      }

      // Generate unique student token
      let token = nanoid(32);
      let existing = await prisma.studentSession.findUnique({
        where: { token },
      });
      while (existing) {
        token = nanoid(32);
        existing = await prisma.studentSession.findUnique({
          where: { token },
        });
      }

      const studentSession = await prisma.studentSession.create({
        data: {
          sessionId: session.id,
          studentName,
          token,
        },
      });

      res.status(201).json({
        studentToken: studentSession.token,
        session: {
          id: session.id,
          slug: session.slug,
          isActive: session.isActive,
        },
        assignments: session.assignments.map((sa) => ({
          id: sa.assignment.id,
          title: sa.assignment.title,
          description: sa.assignment.description,
          starterCode: sa.assignment.starterCode,
          timeLimitMin: sa.assignment.timeLimitMin,
          expectedOutput: sa.assignment.expectedOutput,
          testInput: sa.assignment.testInput,
          order: sa.order,
        })),
      });
    } catch (err) {
      console.error('[Join Session Error]', err);
      res.status(500).json({ error: 'Не удалось присоединиться к сессии' });
    }
  }
);

// GET /api/students/me — get current student session info
router.get('/me', async (req: Request, res: Response) => {
  try {
    const token = req.headers['x-student-token'] as string;

    if (!token) {
      res.status(401).json({ error: 'Токен студента не предоставлен' });
      return;
    }

    const studentSession = await prisma.studentSession.findUnique({
      where: { token },
      include: {
        session: {
          include: {
            assignments: {
              include: {
                assignment: true,
              },
              orderBy: { order: 'asc' },
            },
          },
        },
      },
    });

    if (!studentSession) {
      res.status(401).json({ error: 'Неверный токен студента' });
      return;
    }

    res.json({
      studentSession: {
        id: studentSession.id,
        studentName: studentSession.studentName,
        sessionId: studentSession.sessionId,
        createdAt: studentSession.createdAt,
      },
      assignments: studentSession.session.assignments.map((sa) => ({
        id: sa.assignment.id,
        title: sa.assignment.title,
        description: sa.assignment.description,
        starterCode: sa.assignment.starterCode,
        timeLimitMin: sa.assignment.timeLimitMin,
        expectedOutput: sa.assignment.expectedOutput,
        testInput: sa.assignment.testInput,
        order: sa.order,
      })),
      session: {
        id: studentSession.session.id,
        slug: studentSession.session.slug,
        isActive: studentSession.session.isActive,
      },
    });
  } catch (err) {
    console.error('[Get Student Me Error]', err);
    res.status(500).json({ error: 'Не удалось получить данные студента' });
  }
});

export default router;
