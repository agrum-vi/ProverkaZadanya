const PISTON_API = 'https://emkc.org/api/v2/piston/execute';

interface PistonResponse {
  run: {
    stdout: string;
    stderr: string;
    code: number;
    output: string;
  };
}

/**
 * Execute Python code via Piston API.
 * @param code - Python source code to execute
 * @param input - Optional stdin input
 * @returns Object with output and error (if any)
 */
export async function executePython(
  code: string,
  input?: string
): Promise<{ output: string; error: string | null }> {
  // BUG-013 FIX: AbortController with 15-second timeout
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(PISTON_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        language: 'python',
        version: '3.10.0',
        files: [{ content: code }],
        stdin: input || '',
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        output: '',
        error: `Ошибка сервиса выполнения кода (HTTP ${response.status})`,
      };
    }

    const data = (await response.json()) as PistonResponse;

    const error = data.run.stderr || (data.run.code !== 0 ? data.run.output : null);

    return {
      output: data.run.stdout || data.run.output,
      error: error || null,
    };
  } catch (err: unknown) {
    // Check if the error is due to abort (timeout)
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        output: '',
        error: 'Превышено время выполнения кода (15 секунд)',
      };
    }
    return {
      output: '',
      error: 'Не удалось подключиться к сервису выполнения кода',
    };
  } finally {
    clearTimeout(timeout);
  }
}
