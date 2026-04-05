import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { StudentMeResponse, AssignmentInSession } from '../types';
import { studentsApi } from '../api';

interface StudentContextType {
  studentSession: StudentMeResponse['studentSession'] | null;
  /** @deprecated Use `assignments` instead. Returns the first assignment for backwards compatibility. */
  assignment: AssignmentInSession | null;
  session: StudentMeResponse['session'] | null;
  assignments: AssignmentInSession[];
  studentToken: string | null;
  isLoading: boolean;
  loadSession: (token: string) => Promise<void>;
  clearSession: () => void;
}

const StudentContext = createContext<StudentContextType | undefined>(undefined);

export function StudentProvider({ children }: { children: React.ReactNode }) {
  const [studentSession, setStudentSession] =
    useState<StudentMeResponse['studentSession'] | null>(null);
  const [assignments, setAssignments] = useState<AssignmentInSession[]>([]);
  const [session, setSession] =
    useState<StudentMeResponse['session'] | null>(null);
  const [studentToken, setStudentToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadSession = useCallback(async (token: string) => {
    setStudentToken(token);
    try {
      const res = await studentsApi.me(token);
      setStudentSession(res.data.studentSession);
      setAssignments(res.data.assignments || []);
      setSession(res.data.session);
    } catch {
      setStudentSession(null);
      setAssignments([]);
      setSession(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const clearSession = useCallback(() => {
    setStudentSession(null);
    setAssignments([]);
    setSession(null);
    setStudentToken(null);
    setIsLoading(true);
  }, []);

  useEffect(() => {
    // Check URL for token
    const path = window.location.pathname;
    const workspaceMatch = path.match(/^\/workspace\/(.+)$/);
    if (workspaceMatch) {
      loadSession(workspaceMatch[1]);
    } else {
      setIsLoading(false);
    }
  }, [loadSession]);

  // Backwards-compatible: first assignment
  const assignment = assignments.length > 0 ? assignments[0] : null;

  return (
    <StudentContext.Provider
      value={{
        studentSession,
        assignment,
        session,
        assignments,
        studentToken,
        isLoading,
        loadSession,
        clearSession,
      }}
    >
      {children}
    </StudentContext.Provider>
  );
}

export function useStudent() {
  const context = useContext(StudentContext);
  if (context === undefined) {
    throw new Error('useStudent must be used within a StudentProvider');
  }
  return context;
}
