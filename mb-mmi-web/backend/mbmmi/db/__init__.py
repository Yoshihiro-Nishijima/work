from os import PathLike, fspath
from typing import Any
from urllib.parse import quote

from sqlalchemy import create_engine
from sqlalchemy.engine.interfaces import DBAPIConnection
from sqlalchemy.pool import ConnectionPoolEntry


def create_engine_readonly(path: str | PathLike[str], **kwargs: Any):
    return create_engine(
        f"sqlite:///file:{quote(fspath(path))}?mode=ro&uri=true",
        **kwargs,
    )


def create_engine_immutable(path: str | PathLike[str], **kwargs: Any):
    return create_engine(
        f"sqlite:///file:{quote(fspath(path))}?immutable=true&uri=true",
        **kwargs,
    )


def create_engine_readwrite(path: str | PathLike[str], **kwargs: Any):
    return create_engine(
        f"sqlite:///file:{quote(fspath(path))}?uri=true",
        **kwargs,
    )


def tune_connection(
    dbapi_connection: DBAPIConnection, _connection_record: ConnectionPoolEntry
):
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA synchronous=OFF")
    cursor.execute("PRAGMA journal_mode=MEMORY")
    cursor.close()
