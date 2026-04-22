import subprocess
import tempfile
import asyncio
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel

router = APIRouter(prefix="/execute", tags=["execute"])


class ExecuteRequest(BaseModel):
    code: str
    language: str = "python"


class ExecuteResponse(BaseModel):
    output: str
    error: str | None = None
    exit_code: int


async def run_code_async(code: str, timeout: int = 10) -> tuple[str, str, int]:
    with tempfile.NamedTemporaryFile(mode='w', suffix='.py', delete=False) as f:
        f.write(code)
        temp_file = f.name

    proc = await asyncio.create_subprocess_exec(
        'python3', temp_file,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )

    try:
        stdout, stderr = await asyncio.wait_for(proc.communicate(), timeout=timeout)
        output = stdout.decode() if stdout else ""
        error = stderr.decode() if stderr else ""
        return output, error, proc.returncode if proc.returncode else 0
    except asyncio.TimeoutError:
        proc.kill()
        await proc.wait()
        return "", "Превышен таймаут выполнения", 1
    finally:
        import os
        try:
            os.unlink(temp_file)
        except:
            pass


@router.post("", response_model=ExecuteResponse)
async def execute_code(request: ExecuteRequest):
    if request.language != "python":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Язык {request.language} не поддерживается"
        )

    try:
        output, error, exit_code = await run_code_async(request.code)
        return ExecuteResponse(output=output, error=error if error else None, exit_code=exit_code)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Ошибка выполнения: {str(e)}"
        )