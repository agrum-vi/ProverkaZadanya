import dotenv from 'dotenv';
dotenv.config();

// SEC-01 FIX: Fail fast if JWT_SECRET is not set or uses default value
if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'your-super-secret-jwt-key-change-me') {
  console.error('FATAL: JWT_SECRET is not set or uses default value');
  process.exit(1);
}

import express from 'express';
import cors from 'cors';

import authRoutes from './routes/auth';
import assignmentRoutes from './routes/assignments';
import sessionRoutes from './routes/sessions';
import studentRoutes from './routes/students';
import submissionRoutes from './routes/submissions';
import cheatLogRoutes from './routes/cheatLogs';
import executeRoutes from './routes/execute';

const app = express();
const PORT = process.env.PORT || 4000;

// CORS configuration
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  })
);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/submissions', submissionRoutes);
app.use('/api/cheat-logs', cheatLogRoutes);
app.use('/api/execute', executeRoutes);

// Error handling middleware
app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error('[ERROR]', err);
    res.status(500).json({
      error: 'Internal server error',
      message: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
  }
);

app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
});

export default app;
