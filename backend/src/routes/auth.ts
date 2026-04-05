import { Router, Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import prisma from '../prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// POST /api/auth/register — one-time setup only
router.post(
  '/register',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 6 }),
    body('name').trim().isLength({ min: 1 }),
  ],
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({ errors: errors.array() });
        return;
      }

      // Only one teacher allowed — block if already exists
      const existingCount = await prisma.teacher.count();
      if (existingCount > 0) {
        res.status(403).json({ error: 'Регистрация закрыта — аккаунт уже создан. Войдите.' });
        return;
      }

      const { email, password, name } = req.body;

      const passwordHash = await bcrypt.hash(password, 12);

      const teacher = await prisma.teacher.create({
        data: { email, passwordHash, name },
      });

      const token = jwt.sign(
        { teacherId: teacher.id },
        process.env.JWT_SECRET!,
        { expiresIn: '7d' }
      );

      res.status(201).json({
        token,
        teacher: {
          id: teacher.id,
          email: teacher.email,
          name: teacher.name,
        },
      });
    } catch (err) {
      console.error('[Register Error]', err);
      res.status(500).json({ error: 'Не удалось создать аккаунт' });
    }
  }
);

// POST /api/auth/login
router.post(
  '/login',
  [body('email').isEmail().normalizeEmail(), body('password').notEmpty()],
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({ errors: errors.array() });
        return;
      }

      const { email, password } = req.body;

      const teacher = await prisma.teacher.findUnique({ where: { email } });
      if (!teacher) {
        res.status(401).json({ error: 'Invalid email or password' });
        return;
      }

      const valid = await bcrypt.compare(password, teacher.passwordHash);
      if (!valid) {
        res.status(401).json({ error: 'Invalid email or password' });
        return;
      }

      const token = jwt.sign(
        { teacherId: teacher.id },
        process.env.JWT_SECRET!,
        { expiresIn: '7d' }
      );

      res.json({
        token,
        teacher: {
          id: teacher.id,
          email: teacher.email,
          name: teacher.name,
        },
      });
    } catch (err) {
      console.error('[Login Error]', err);
      res.status(500).json({ error: 'Failed to login' });
    }
  }
);

// GET /api/auth/me
router.get('/me', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const teacher = await prisma.teacher.findUnique({
      where: { id: req.teacherId },
      select: { id: true, email: true, name: true, createdAt: true },
    });

    if (!teacher) {
      res.status(404).json({ error: 'Teacher not found' });
      return;
    }

    res.json({ teacher });
  } catch (err) {
    console.error('[Get Me Error]', err);
    res.status(500).json({ error: 'Failed to fetch teacher' });
  }
});

// PUT /api/auth/profile — update teacher name
router.put(
  '/profile',
  authMiddleware,
  [body('name').trim().isLength({ min: 1 }).withMessage('Имя обязательно')],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({ errors: errors.array() });
        return;
      }

      const { name } = req.body;
      const updated = await prisma.teacher.update({
        where: { id: req.teacherId },
        data: { name },
        select: { id: true, email: true, name: true, createdAt: true },
      });

      res.json({ teacher: updated });
    } catch (err) {
      console.error('[Update Profile Error]', err);
      res.status(500).json({ error: 'Не удалось обновить профиль' });
    }
  }
);

// PUT /api/auth/password — change password
router.put(
  '/password',
  authMiddleware,
  [
    body('currentPassword').notEmpty().withMessage('Текущий пароль обязателен'),
    body('newPassword').isLength({ min: 6 }).withMessage('Новый пароль минимум 6 символов'),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({ errors: errors.array() });
        return;
      }

      const { currentPassword, newPassword } = req.body;

      const teacher = await prisma.teacher.findUnique({
        where: { id: req.teacherId },
      });
      if (!teacher) {
        res.status(404).json({ error: 'Учитель не найден' });
        return;
      }

      const valid = await bcrypt.compare(currentPassword, teacher.passwordHash);
      if (!valid) {
        res.status(401).json({ error: 'Неверный текущий пароль' });
        return;
      }

      const passwordHash = await bcrypt.hash(newPassword, 12);
      await prisma.teacher.update({
        where: { id: req.teacherId },
        data: { passwordHash },
      });

      res.json({ message: 'Пароль изменён' });
    } catch (err) {
      console.error('[Change Password Error]', err);
      res.status(500).json({ error: 'Не удалось изменить пароль' });
    }
  }
);

// GET /api/auth/stats — teacher statistics
router.get('/stats', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const [assignmentCount, sessionCount, studentCount] = await Promise.all([
      prisma.assignment.count({ where: { teacherId: req.teacherId } }),
      prisma.session.count({
        where: {
          assignments: {
            some: {
              assignment: { teacherId: req.teacherId },
            },
          },
        },
      }),
      prisma.studentSession.count({
        where: {
          session: {
            assignments: {
              some: {
                assignment: { teacherId: req.teacherId },
              },
            },
          },
        },
      }),
    ]);

    res.json({ stats: { assignmentCount, sessionCount, studentCount } });
  } catch (err) {
    console.error('[Get Stats Error]', err);
    res.status(500).json({ error: 'Не удалось получить статистику' });
  }
});

export default router;
