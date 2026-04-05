import api from './client';
import type {
  Teacher,
  Assignment,
  Session,
  Submission,
  CheatLog,
  SessionDetail,
  JoinResponse,
  StudentMeResponse,
} from '../types';

// Auth API
export const authApi = {
  register: (data: { email: string; password: string; name: string }) =>
    api.post<{ token: string; teacher: Teacher }>('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post<{ token: string; teacher: Teacher }>('/auth/login', data),
  me: () => api.get<{ teacher: Teacher }>('/auth/me'),
  updateProfile: (data: { name: string }) =>
    api.put<{ teacher: Teacher }>('/auth/profile', data),
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    api.put<{ message: string }>('/auth/password', data),
  getStats: () =>
    api.get<{ stats: { assignmentCount: number; sessionCount: number; studentCount: number } }>('/auth/stats'),
};

// Assignments API
export const assignmentsApi = {
  getAll: () =>
    api.get<{ assignments: Assignment[] }>('/assignments'),
  getById: (id: string) =>
    api.get<{ assignment: Assignment }>(`/assignments/${id}`),
  create: (data: {
    title: string;
    description: string;
    starterCode?: string;
    timeLimitMin?: number;
    expectedOutput?: string;
    testInput?: string;
  }) => api.post<{ assignment: Assignment }>('/assignments', data),
  update: (
    id: string,
    data: {
      title?: string;
      description?: string;
      starterCode?: string;
      timeLimitMin?: number;
      expectedOutput?: string;
      testInput?: string;
    }
  ) => api.put<{ assignment: Assignment }>(`/assignments/${id}`, data),
  delete: (id: string) =>
    api.delete<{ message: string }>(`/assignments/${id}`),
};

// Sessions API
export const sessionsApi = {
  getAll: () =>
    api.get<{ sessions: (Session & { assignmentCount: number; studentCount: number })[] }>('/sessions'),
  create: (data: { assignmentIds: string[] }) =>
    api.post<{ session: Session; fullUrl: string }>('/sessions', data),
  getBySlug: (slug: string) =>
    api.get<SessionDetail>(`/sessions/${slug}`),
  close: (id: string) =>
    api.put<{ session: Session }>(`/sessions/${id}/close`, {}),
  getResults: (id: string) =>
    api.get(`/sessions/${id}/results`),
};

// Students API (public)
export const studentsApi = {
  join: (data: { sessionSlug: string; studentName: string }) =>
    api.post<JoinResponse>('/students/join', data),
  me: (studentToken: string) =>
    api.get<StudentMeResponse>('/students/me', {
      headers: { 'X-Student-Token': studentToken },
    }),
};

// Submissions API
export const submissionsApi = {
  create: (
    data: { code: string; assignmentId: string; runCode?: boolean },
    studentToken: string
  ) =>
    api.post<{ submission: Submission }>('/submissions', data, {
      headers: { 'X-Student-Token': studentToken },
    }),
  getByAssignment: (assignmentId: string) =>
    api.get<{ submissions: Submission[] }>(
      `/submissions/assignment/${assignmentId}`
    ),
  getBySession: (sessionId: string) =>
    api.get<{ submissions: Submission[] }>(
      `/submissions/session/${sessionId}`
    ),
  getById: (id: string) =>
    api.get<{ submission: Submission }>(`/submissions/${id}`),
  grade: (
    id: string,
    data: { grade?: string; teacherComment?: string }
  ) =>
    api.put<{ submission: Submission }>(`/submissions/${id}/grade`, data),
};

// Cheat Logs API
export const cheatLogsApi = {
  create: (
    data: { submissionId: string; eventType: string; details?: string },
    studentToken: string
  ) =>
    api.post<{ cheatLog: CheatLog }>('/cheat-logs', data, {
      headers: { 'X-Student-Token': studentToken },
    }),
  getBySubmission: (submissionId: string) =>
    api.get<{ cheatLogs: CheatLog[] }>(
      `/cheat-logs/submission/${submissionId}`
    ),
  getAll: (params?: {
    eventType?: string;
    studentName?: string;
    assignmentId?: string;
    sessionId?: string;
  }) =>
    api.get<{ logs: import('../types').CheatLogWithDetails[] }>(
      '/cheat-logs/all',
      { params }
    ),
};

// Execute API (code execution via Piston)
export const executeApi = {
  execute: (code: string, input?: string, expectedOutput?: string) =>
    api.post<{ output: string; error: string | null; passed: boolean | null }>(
      '/execute',
      { code, input, expectedOutput }
    ),
};
