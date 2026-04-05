import { Router } from 'express';
import { nanoid } from 'nanoid';
import prisma from '../prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// POST /api/sessions — create a new session with multiple assignments
router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { assignmentIds } = req.body;

    if (!assignmentIds || !Array.isArray(assignmentIds) || assignmentIds.length === 0) {
      res.status(400).json({ error: 'assignmentIds (массив) обязателен' });
      return;
    }

    // Verify all assignments belong to this teacher
    const assignments = await prisma.assignment.findMany({
      where: {
        id: { in: assignmentIds },
        teacherId: req.teacherId,
      },
    });

    if (assignments.length !== assignmentIds.length) {
      res.status(404).json({ error: 'Одно или несколько заданий не найдены' });
      return;
    }

    // Generate unique slug
    let slug = nanoid(8);
    let existing = await prisma.session.findUnique({ where: { slug } });
    while (existing) {
      slug = nanoid(8);
      existing = await prisma.session.findUnique({ where: { slug } });
    }

    const session = await prisma.session.create({
      data: {
        slug,
        isActive: true,
      },
    });

    // Create SessionAssignment records
    await prisma.sessionAssignment.createMany({
      data: assignmentIds.map((id: string, index: number) => ({
        sessionId: session.id,
        assignmentId: id,
        order: index,
      })),
    });

    // Fetch assignments with order
    const sessionAssignments = await prisma.sessionAssignment.findMany({
      where: { sessionId: session.id },
      include: { assignment: true },
      orderBy: { order: 'asc' },
    });

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const fullUrl = `${frontendUrl}/join/${slug}`;

    res.status(201).json({
      session,
      fullUrl,
      assignments: sessionAssignments.map((sa) => ({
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
    console.error('[Create Session Error]', err);
    res.status(500).json({ error: 'Не удалось создать сессию' });
  }
});

// GET /api/sessions — teacher's sessions (auth required)
router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const sessions = await prisma.session.findMany({
      where: {
        assignments: {
          some: {
            assignment: { teacherId: req.teacherId },
          },
        },
      },
      include: {
        _count: {
          select: { assignments: true, students: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      sessions: sessions.map((s) => ({
        id: s.id,
        slug: s.slug,
        isActive: s.isActive,
        startsAt: s.startsAt,
        endsAt: s.endsAt,
        createdAt: s.createdAt,
        assignmentCount: s._count.assignments,
        studentCount: s._count.students,
      })),
    });
  } catch (err) {
    console.error('[Get Sessions Error]', err);
    res.status(500).json({ error: 'Не удалось получить сессии' });
  }
});

// GET /api/sessions/:slug — public, returns session info for students
router.get('/:slug', async (req, res) => {
  try {
    const session = await prisma.session.findUnique({
      where: { slug: req.params.slug },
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

    res.json({
      session: {
        id: session.id,
        slug: session.slug,
        isActive: session.isActive,
        startsAt: session.startsAt,
        endsAt: session.endsAt,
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
    console.error('[Get Session Error]', err);
    res.status(500).json({ error: 'Не удалось получить сессию' });
  }
});

// GET /api/sessions/:id/results — teacher sees full session results matrix (students × assignments)
router.get('/:id/results', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const session = await prisma.session.findFirst({
      where: { id: req.params.id },
      include: {
        assignments: {
          include: { assignment: true },
          orderBy: { order: 'asc' },
        },
        students: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!session) {
      res.status(404).json({ error: 'Сессия не найдена' });
      return;
    }

    // Check ownership
    const isOwner = session.assignments.some(
      (sa) => sa.assignment.teacherId === req.teacherId
    );
    if (!isOwner) {
      res.status(404).json({ error: 'Сессия не найдена' });
      return;
    }

    // Fetch all submissions for this session's assignments
    const assignmentIds = session.assignments.map((a) => a.assignmentId);
    const submissions = await prisma.submission.findMany({
      where: {
        assignmentId: { in: assignmentIds },
        studentSession: { sessionId: session.id },
      },
      include: {
        studentSession: {
          select: { id: true, studentName: true },
        },
        assignment: {
          select: { id: true, title: true },
        },
        _count: {
          select: { cheatLogs: true },
        },
      },
      orderBy: [{ submittedAt: 'desc' }],
    });

    // Build matrix: student → { assignmentId → latest submission }
    const matrix = new Map<string, Map<string, typeof submissions[0]>>();

    for (const sub of submissions) {
      const studentId = sub.studentSession.id;
      if (!matrix.has(studentId)) {
        matrix.set(studentId, new Map());
      }
      const studentMap = matrix.get(studentId)!;
      const existing = studentMap.get(sub.assignmentId);
      if (!existing || sub.version > existing.version) {
        studentMap.set(sub.assignmentId, sub);
      }
    }

    // Build response
    const students = session.students.map((student) => {
      const studentSubs = matrix.get(student.id) || new Map();
      const results = session.assignments.map((sa) => {
        const sub = studentSubs.get(sa.assignmentId);
        return {
          assignmentId: sa.assignmentId,
          assignmentTitle: sa.assignment.title,
          hasSubmission: !!sub,
          version: sub?.version || null,
          grade: sub?.grade || null,
          passed: sub?.passed || null,
          cheatLogs: sub?._count.cheatLogs || 0,
          submittedAt: sub?.submittedAt || null,
          submissionId: sub?.id || null,
        };
      });

      const submittedCount = results.filter((r) => r.hasSubmission).length;
      const gradedCount = results.filter((r) => r.grade !== null).length;
      const totalCheatLogs = results.reduce((sum, r) => sum + r.cheatLogs, 0);

      return {
        studentId: student.id,
        studentName: student.studentName,
        joinedAt: student.createdAt,
        submittedCount,
        gradedCount,
        totalCheatLogs,
        results,
      };
    });

    res.json({
      session: {
        id: session.id,
        slug: session.slug,
        isActive: session.isActive,
        startsAt: session.startsAt,
        endsAt: session.endsAt,
      },
      assignments: session.assignments.map((sa) => ({
        id: sa.assignmentId,
        title: sa.assignment.title,
      })),
      students,
    });
  } catch (err) {
    console.error('[Get Session Results Error]', err);
    res.status(500).json({ error: 'Не удалось получить результаты сессии' });
  }
});

// PUT /api/sessions/:id/close — close a session
router.put('/:id/close', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const session = await prisma.session.findFirst({
      where: { id: req.params.id },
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

    const updated = await prisma.session.update({
      where: { id: req.params.id },
      data: { isActive: false, endsAt: new Date() },
    });

    res.json({ session: updated });
  } catch (err) {
    console.error('[Close Session Error]', err);
    res.status(500).json({ error: 'Не удалось завершить сессию' });
  }
});

export default router;
