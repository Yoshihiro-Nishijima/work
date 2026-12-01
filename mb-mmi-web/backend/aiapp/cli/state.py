from anyio.abc import Process


class CliState:
    ai_process: Process = None
    gpu_id: int = 0
    tmp_dir: str = ""
