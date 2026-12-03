from logging import getLogger
from os import PathLike, fsdecode, rename, unlink
from os.path import dirname
from tempfile import NamedTemporaryFile

from anyio import run_process, sleep
from anyio.to_thread import run_sync
from mbmmi.env import get_settings
from orjson import dumps

logger = getLogger(__name__)


async def watch_storage(
    interval: float = 5 * 60,
    *,
    output_path: str | bytes | PathLike[str] | PathLike[bytes] | None = None,
):
    command = [
        "df",
        "--human-readable",
        "--portability",
        fsdecode(get_settings().result_dir),
        fsdecode(get_settings().tool_dir),
    ]
    dest = fsdecode(
        get_settings().storage_usage if output_path is None else output_path
    )
    output_dir = dirname(dest)

    def write_json(data):
        f = NamedTemporaryFile(dir=output_dir, delete=False)

        try:
            f.write(dumps(data))
            f.flush()
            rename(f.name, dest)
        except Exception:
            unlink(f.name)
            raise
        finally:
            f.close()

    delay: float = 0

    while True:
        await sleep(delay)

        delay = interval

        try:
            process = await run_process(command, check=False)
        except OSError as exc:
            logger.error(f"{command}: {exc}")  # noqa: TRY400
            continue

        if process.returncode:
            logger.error(process)
            continue

        try:

            def safe_decode(val):
                return val.decode() if isinstance(val, bytes) else val

            # 単位変換
            def normalize_unit(value: str) -> str:
                return (
                    value.replace("B", "Bytes")
                    .replace("K", "KB")
                    .replace("M", "MB")
                    .replace("T", "TB")
                    .replace("G", "GB")
                )

            def parse_df_line(line: str):
                fields = line.split(maxsplit=5)
                # Filesystem  Size  Used  Avail  Use%  Mounted on
                return {
                    "available": normalize_unit(safe_decode(fields[3])),
                    "use": safe_decode(fields[4]),
                    "mount": fields[5],
                }

            result_info = parse_df_line(process.stdout.splitlines()[1])
            tool_info = parse_df_line(process.stdout.splitlines()[2])

            if result_info["mount"] == tool_info["mount"]:
                data = {
                    "result": {
                        "available": result_info["available"],
                        "use": result_info["use"],
                    }
                }
            else:
                data = {
                    "toolData": {
                        "available": tool_info["available"],
                        "use": tool_info["use"],
                    },
                    "result": {
                        "available": result_info["available"],
                        "use": result_info["use"],
                    },
                }

        except IndexError:
            logger.exception("Failed to parse df output")
            continue

        try:
            await run_sync(write_json, data)
        except OSError:
            logger.exception(f"Failed to write the storage usage: {dest}")
