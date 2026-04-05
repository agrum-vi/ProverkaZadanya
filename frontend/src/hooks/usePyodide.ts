import { useState, useEffect, useCallback, useRef } from 'react';
import { loadPyodide, type PyodideInterface } from 'pyodide';

/**
 * Hook for running Python code in the browser via Pyodide (WebAssembly).
 *
 * Pyodide runs entirely client-side — no server needed.
 * The runtime is loaded once from CDN and cached for all subsequent executions.
 *
 * Limitations:
 * - ~10 MB initial download (cached by browser after first load)
 * - input() only works with pre-defined stdin
 * - No C extensions, no file system access
 */
interface UsePyodideReturn {
  /** true while Pyodide runtime is being downloaded/initialised */
  isLoading: boolean;
  /** true while user code is currently executing */
  isRunning: boolean;
  /** stdout from the last execution */
  output: string;
  /** stderr / runtime errors from the last execution */
  error: string | null;
  /** Whether the output matched the expected output (null = not checked) */
  passed: boolean | null;
  /** Run code without comparison */
  runCode: (code: string, input?: string) => Promise<void>;
  /** Run code and compare stdout against expectedOutput */
  checkCode: (code: string, expectedOutput: string, input?: string) => Promise<void>;
  /** Clear output / error / passed state */
  clear: () => void;
}

const PYODIDE_INDEX_URL = 'https://cdn.jsdelivr.net/pyodide/v0.24.1/full/';

export function usePyodide(): UsePyodideReturn {
  const pyodideRef = useRef<PyodideInterface | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [output, setOutput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [passed, setPassed] = useState<boolean | null>(null);

  // Load Pyodide runtime once on mount
  useEffect(() => {
    let mounted = true;

    loadPyodide({ indexURL: PYODIDE_INDEX_URL })
      .then((py) => {
        if (mounted) {
          pyodideRef.current = py;
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (mounted) {
          console.error('[Pyodide] Failed to load:', err);
          setError('Не удалось загрузить среду выполнения Python. Проверьте интернет-соединение.');
          setIsLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  /**
   * Internal helper: run code and capture stdout/stderr.
   * Resets stdout before each run so outputs don't accumulate.
   */
  const runPython = useCallback(
    async (code: string, input?: string): Promise<{ stdout: string; stderr: string }> => {
      const py = pyodideRef.current;
      if (!py) throw new Error('Pyodide is not ready');

      // Reset stdout / stderr
      py.runPython(`
import sys
from io import StringIO
sys.stdout = StringIO()
sys.stderr = StringIO()
`);

      // If test input is provided, override stdin
      if (input) {
        py.runPython(`
import io
sys.stdin = io.StringIO(${JSON.stringify(input)})
`);
      }

      // Execute user code
      await py.runPythonAsync(code);

      // Capture results
      const stdout = py.runPython('sys.stdout.getvalue()') as string;
      const stderr = py.runPython('sys.stderr.getvalue()') as string;

      return { stdout, stderr };
    },
    []
  );

  const runCode = useCallback(
    async (code: string, input?: string) => {
      if (!code.trim()) return;
      setIsRunning(true);
      setOutput('');
      setError(null);
      setPassed(null);

      try {
        const { stdout, stderr } = await runPython(code, input);
        setOutput(stdout);
        if (stderr) {
          setError(stderr);
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Неизвестная ошибка';
        setError(message);
      } finally {
        setIsRunning(false);
      }
    },
    [runPython]
  );

  const checkCode = useCallback(
    async (code: string, expectedOutput: string, input?: string) => {
      if (!code.trim()) return;
      setIsRunning(true);
      setOutput('');
      setError(null);
      setPassed(null);

      try {
        const { stdout, stderr } = await runPython(code, input);
        setOutput(stdout);
        if (stderr) {
          setError(stderr);
          setPassed(false);
        } else {
          const isMatch = stdout.trim() === expectedOutput.trim();
          setPassed(isMatch);
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Неизвестная ошибка';
        setError(message);
        setPassed(false);
      } finally {
        setIsRunning(false);
      }
    },
    [runPython]
  );

  const clear = useCallback(() => {
    setOutput('');
    setError(null);
    setPassed(null);
  }, []);

  return { isLoading, isRunning, output, error, passed, runCode, checkCode, clear };
}
