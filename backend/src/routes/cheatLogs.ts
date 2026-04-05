import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import prisma from '../prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// POST /api/cheat-logs — student logs a cheat event
router.post(
  '/',
  [
    body('submissionId').isUUID().withMessage('submissionId обязателен'),
    body('eventType').isString().withMessage('Тип события обязателен'),
    body('details').optional().isString(),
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

      const { submissionId, eventType, details } = req.body;

      const studentSession = await prisma.studentSession.findUnique({
        where: { token: studentToken },
      });

      if (!studentSession) {
        res.status(401).json({ error: 'Неверный токен студента' });
        return;
      }

      // Verify the submission belongs to this student
      const submission = await prisma.submission.findFirst({
        where: {
          id: submissionId,
          studentSessionId: studentSession.id,
        },
      });

      if (!submission) {
        res.status(404).json({ error: 'Отправка не найдена' });
        return;
      }

      const cheatLog = await prisma.cheatLog.create({
        data: {
          submissionId,
          eventType,
          details: details || null,
        },
      });

      res.status(201).json({ cheatLog });
    } catch (err) {
      console.error('[Create Cheat Log Error]', err);
      res.status(500).json({ error: 'Не удалось создать лог нарушений' });
    }
  }
);

// GET /api/cheat-logs/all — all cheat logs for teacher's assignments
router.get(
  '/all',
  authMiddleware,
  async (req: AuthRequest, res: Response) => {
    try {
      const { eventType, studentName, assignmentId, sessionId } = req.query;

      // Build where clause — only logs belonging to this teacher's assignments
      const where: Record<string, unknown> = {
        submission: {
          assignment: {
            teacherId: req.teacherId,
          },
        },
      };

      // Optional filters
      if (eventType && typeof eventType === 'string') {
        where.eventType = eventType;
      }
      if (assignmentId && typeof assignmentId === 'string') {
        (where.submission as Record<string, unknown>).assignmentId = assignmentId;
      }
      if (sessionId && typeof sessionId === 'string') {
        (where.submission as Record<string, unknown>).studentSession = {
          sessionId,
        };
      }
      if (studentName && typeof studentName === 'string') {
        (where.submission as Record<string, unknown>).studentSession = {
          ...((where.submission as Record<string, unknown>).studentSession || {}),
          studentName: {
            contains: studentName,
            mode: 'insensitive' as const,
          },
        };
      }

      const cheatLogs = await prisma.cheatLog.findMany({
        where,
        include: {
          submission: {
            include: {
              studentSession: {
                select: {
                  id: true,
                  studentName: true,
                  token: true,
                  sessionId: true,
                  session: {
                    select: {
                      slug: true,
                      isActive: true,
                    },
                  },
                },
              },
              assignment: {
                select: {
                  id: true,
                  title: true,
                },
              },
            },
          },
        },
        orderBy: { timestamp: 'desc' },
      });

      // Flatten for easier frontend consumption
      const logs = cheatLogs.map((log) => ({
        id: log.id,
        eventType: log.eventType,
        timestamp: log.timestamp,
        details: log.details,
        studentName: log.submission.studentSession.studentName,
        studentToken: log.submission.studentSession.token,
        sessionId: log.submission.studentSession.sessionId,
        sessionSlug: log.submission.studentSession.session.slug,
        sessionIsActive: log.submission.studentSession.session.isActive,
        assignmentId: log.submission.assignment.id,
        assignmentTitle: log.submission.assignment.title,
        submissionId: log.submission.id,
        submissionVersion: log.submission.version,
        submittedAt: log.submission.submittedAt,
      }));

      res.json({ logs });
    } catch (err) {
      console.error('[Get All Cheat Logs Error]', err);
      res.status(500).json({ error: 'Не удалось получить логи' });
    }
  }
);

// GET /api/cheat-logs/submission/:submissionId — get cheat logs for a submission (teacher)
// Also aliased as GET /api/submissions/:submissionId/cheat-logs (see server.ts)
router.get(
  '/submission/:submissionId',
  authMiddleware,
  async (req: AuthRequest, res: Response) => {
    try {
      const submission = await prisma.submission.findFirst({
        where: { id: req.params.submissionId },
        include: {
          assignment: {
            select: { teacherId: true },
          },
        },
      });

      if (
        !submission ||
        submission.assignment.teacherId !== req.teacherId
      ) {
        res.status(404).json({ error: 'Отправка не найдена' });
        return;
      }

      const cheatLogs = await prisma.cheatLog.findMany({
        where: { submissionId: req.params.submissionId },
        orderBy: { timestamp: 'asc' },
      });

      res.json({ cheatLogs });
    } catch (err) {
      console.error('[Get Cheat Logs Error]', err);
      res.status(500).json({ error: 'Не удалось получить логи' });
    }
  }
);

export default router;
