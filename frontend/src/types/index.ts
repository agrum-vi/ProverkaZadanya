export interface Teacher {
  id: string;
  email: string;
  name: string;
  createdAt?: string;
}

export interface Assignment {
  id: string;
  title: string;
  description: string;
  starterCode: string | null;
  timeLimitMin: number;
  teacherId: string;
  expectedOutput?: string;
  testInput?: string;
  createdAt: string;
  _count?: {
    submissions: number;
  };
}

/** Lightweight assignment shape returned inside a session context */
export interface AssignmentInSession {
  id: string;
  title: string;
  description: string;
  starterCode: string | null;
  timeLimitMin: number;
  expectedOutput: string | null;
  testInput: string | null;
  order: number;
}

/** Join-table row linking a session to an assignment (with expanded assignment data) */
export interface SessionAssignment {
  id: string;
  sessionId: string;
  assignmentId: string;
  order: number;
  assignment: Assignment;
}

export interface Session {
  id: string;
  slug: string;
  isActive: boolean;
  startsAt: string;
  endsAt: string | null;
  createdAt: string;
  _count?: {
    assignments: number;
  };
  assignmentCount?: number;
  studentCount?: number;
}

export interface StudentSession {
  id: string;
  sessionId: string;
  studentName: string;
  token: string;
  createdAt: string;
}

export interface Submission {
  id: string;
  studentSessionId: string;
  assignmentId: string;
  code: string;
  version: number;
  submittedAt: string;
  grade: string | null;
  teacherComment: string | null;
  output?: string | null;
  passed?: boolean | null;
  assignment?: {
    title: string;
  };
  studentSession?: {
    studentName: string;
    token: string;
    session?: {
      slug: string;
    };
  };
  _count?: {
    cheatLogs: number;
  };
}

export interface CheatLog {
  id: string;
  submissionId: string;
  eventType: 'tab_switch' | 'paste';
  timestamp: string;
  details: string | null;
}

/** Expanded cheat log returned by GET /api/cheat-logs/all */
export interface CheatLogWithDetails {
  id: string;
  eventType: 'tab_switch' | 'paste';
  timestamp: string;
  details: string | null;
  studentName: string;
  studentToken: string;
  sessionId: string;
  sessionSlug: string;
  sessionIsActive: boolean;
  assignmentId: string;
  assignmentTitle: string;
  submissionId: string;
  submissionVersion: number;
  submittedAt: string;
}

export interface SessionDetail {
  session: {
    id: string;
    slug: string;
    isActive: boolean;
    startsAt: string;
    endsAt: string | null;
  };
  assignments: AssignmentInSession[];
}

export interface JoinResponse {
  studentToken: string;
  session: {
    id: string;
    slug: string;
    isActive: boolean;
  };
  assignments: AssignmentInSession[];
}

export interface StudentMeResponse {
  studentSession: {
    id: string;
    studentName: string;
    sessionId: string;
    createdAt: string;
  };
  session: {
    id: string;
    slug: string;
    isActive: boolean;
  };
  assignments: AssignmentInSession[];
}
