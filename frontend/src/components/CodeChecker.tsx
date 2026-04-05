import { useState, useCallback } from 'react';
import { usePyodide } from '../hooks/usePyodide';
import { executeApi } from '../api';

interface CodeCheckerProps {
  code: string;
  expectedOutput?: string;
  testInput?: string;
}

export default function CodeChecker({
  code,
  expectedOutput,
  testInput,
}: CodeCheckerProps) {
  const {
    isLoading: pyLoading,
    isRunning: pyRunning,
    output: pyOutput,
    error: pyError,
    passed: pyPassed,
    runCode: pyRun,
    checkCode: pyCheck,
    clear: pyClear,
  } = usePyodide();

  // Server-side (Piston) fallback state
  const [serverOutput, setServerOutput] = useState('');
  const [serverError, setServerError] = useState<string | null>(null);
  const [serverPassed, setServerPassed] = useState<boolean | null>(null);
  const [serverRunning, setServerRunning] = useState(false);
  const [useServer, setUseServer] = useState(false);

  const handleRun = useCallback(async () => {
    if (!code.trim()) return;

    // Try Pyodide first
    if (!useServer) {
      await pyRun(code, testInput || undefined);
      return;
    }

    // Fallback to Piston server
    setServerRunning(true);
    setServerOutput('');
    setServerError(null);
    setServerPassed(null);
    try {
      const res = await executeApi.execute(code, testInput || undefined);
      if (res.data.error) {
        setServerError(res.data.error);
      } else {
        setServerOutput(res.data.output);
      }
      if (res.data.passed !== null && res.data.passed !== undefined) {
        setServerPassed(res.data.passed);
      }
    } catch {
      setServerError('Не удалось подключиться к серверу выполнения кода');
    } finally {
      setServerRunning(false);
    }
  }, [code, testInput, useServer, pyRun]);

  const handleCheck = useCallback(async () => {
    if (!code.trim() || !expectedOutput) return;

    // Try Pyodide first
    if (!useServer) {
      await pyCheck(code, expectedOutput, testInput || undefined);
      return;
    }

    // Fallback to Piston server
    setServerRunning(true);
    setServerOutput('');
    setServerError(null);
    setServerPassed(null);
    try {
      const res = await executeApi.execute(
        code,
        testInput || undefined,
        expectedOutput
      );
      if (res.data.error) {
        setServerError(res.data.error);
      } else {
        setServerOutput(res.data.output);
      }
      setServerPassed(res.data.passed);
    } catch {
      setServerError('Не удалось подключиться к серверу выполнения кода');
    } finally {
      setServerRunning(false);
    }
  }, [code, expectedOutput, testInput, useServer, pyCheck]);

  const handleReset = useCallback(() => {
    pyClear();
    setServerOutput('');
    setServerError(null);
    setServerPassed(null);
  }, [pyClear]);

  // Determine active state (Pyodide or server)
  const isRunning = useServer ? serverRunning : pyRunning;
  const displayOutput = useServer ? serverOutput : pyOutput;
  const displayError = useServer ? serverError : pyError;
  const displayPassed = useServer ? serverPassed : pyPassed;

  const isPass = displayPassed === true;
  const isFail = displayPassed === false;

  return (
    <div
      className="rounded-xl overflow-hidden"
      style={{
        background: 'var(--bg-secondary)',
        border: '1px solid var(--border-subtle)',
      }}
    >
      {/* Toolbar */}
      <div
        className="flex items-center justify-between px-4 py-2.5 border-b"
        style={{
          background: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full" style={{ background: '#f38ba8' }} />
            <div className="w-3 h-3 rounded-full" style={{ background: '#f9e2af' }} />
            <div className="w-3 h-3 rounded-full" style={{ background: '#a6e3a1' }} />
          </div>
          <span className="text-xs ml-2 font-mono" style={{ color: 'var(--text-muted)' }}>
            Консоль
          </span>
          {/* Engine indicator */}
          {pyLoading && (
            <span className="text-xs ml-1 flex items-center gap-1" style={{ color: 'var(--warning)' }}>
              <svg className="animate-spin w-3 h-3" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Загрузка Python...
            </span>
          )}
          {useServer && !pyLoading && (
            <span className="text-xs ml-1 px-1.5 py-0.5 rounded" style={{ background: 'rgba(249,226,175,0.1)', color: 'var(--warning)' }}>
              Сервер
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {/* Toggle engine button */}
          {!pyLoading && (
            <button
              onClick={() => setUseServer((prev) => !prev)}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium transition-all duration-200"
              style={{
                background: 'rgba(255,255,255,0.05)',
                color: 'var(--text-muted)',
              }}
              title={useServer ? 'Переключить на браузер (Pyodide)' : 'Переключить на сервер (Piston)'}
            >
              {useServer ? (
                <>
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9" />
                  </svg>
                  Браузер
                </>
              ) : (
                <>
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2" />
                  </svg>
                  Сервер
                </>
              )}
            </button>
          )}
          <button
            onClick={handleRun}
            disabled={isRunning || !code.trim() || pyLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              background: 'var(--accent-primary)',
              color: 'var(--bg-primary)',
            }}
          >
            {isRunning ? (
              <>
                <svg className="animate-spin w-3 h-3" fill="none" viewBox="0 0 24 24">
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                  />
                </svg>
                Выполняется...
              </>
            ) : (
              <>
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
                Запустить
              </>
            )}
          </button>
          {expectedOutput && (
            <button
              onClick={handleCheck}
              disabled={isRunning || !code.trim() || pyLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
              style={{
                background: 'var(--success)',
                color: 'var(--bg-primary)',
              }}
            >
              {isRunning ? (
                'Проверяется...'
              ) : (
                <>
                  <svg
                    className="w-3 h-3"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                  Проверить
                </>
              )}
            </button>
          )}
          {(displayOutput || displayError) && (
            <button
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium transition-all duration-200"
              style={{ color: 'var(--text-muted)' }}
            >
              Очистить
            </button>
          )}
        </div>
      </div>

      {/* Result indicator */}
      {isPass && (
        <div
          className="px-4 py-2 border-b flex items-center gap-2"
          style={{
            background: 'rgba(166, 227, 161, 0.08)',
            borderColor: 'rgba(166, 227, 161, 0.15)',
          }}
        >
          <svg
            className="w-4 h-4 flex-shrink-0"
            style={{ color: 'var(--success)' }}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <span className="text-sm font-medium" style={{ color: 'var(--success)' }}>
            Тест пройден!
          </span>
        </div>
      )}
      {isFail && (
        <div
          className="px-4 py-2 border-b flex items-center gap-2"
          style={{
            background: 'rgba(243, 139, 168, 0.08)',
            borderColor: 'rgba(243, 139, 168, 0.15)',
          }}
        >
          <svg
            className="w-4 h-4 flex-shrink-0"
            style={{ color: 'var(--error)' }}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <span className="text-sm font-medium" style={{ color: 'var(--error)' }}>
            Тест не пройден
          </span>
        </div>
      )}

      {/* Pyodide loading state */}
      {pyLoading && (
        <div className="p-8 flex flex-col items-center gap-3" style={{ color: 'var(--text-muted)' }}>
          <div className="relative">
            <div className="w-10 h-10 rounded-full border-2 border-border-subtle" />
            <div className="absolute inset-0 w-10 h-10 rounded-full border-2 border-transparent border-t-peach animate-spin" />
          </div>
          <p className="text-sm">Загрузка среды Python (~10 МБ, один раз)...</p>
          <p className="text-xs" style={{ color: 'var(--text-muted)', opacity: 0.6 }}>
            После загрузки код будет выполняться прямо в браузере
          </p>
        </div>
      )}

      {/* Output / Error */}
      {!pyLoading && (
        <div
          className="p-4 font-mono text-sm min-h-[120px] max-h-[240px] overflow-y-auto"
          style={{ color: 'var(--text-secondary)' }}
        >
          {displayError ? (
            <pre className="whitespace-pre-wrap" style={{ color: 'var(--error)' }}>{displayError}</pre>
          ) : displayOutput ? (
            <pre className="whitespace-pre-wrap">{displayOutput}</pre>
          ) : (
            <p className="text-xs italic" style={{ color: 'var(--text-muted)' }}>
              Нажмите «Запустить» для выполнения кода
            </p>
          )}
        </div>
      )}
    </div>
  );
}
