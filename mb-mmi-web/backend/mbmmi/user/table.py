"""ユーザDBのテーブルマッピング定義
env.py#Settings.user_db  (~/mb/master/user.db)
"""

import logging
from datetime import datetime
from enum import IntEnum
from pathlib import Path

from sqlalchemy.orm import DeclarativeBase, Mapped, MappedAsDataclass, mapped_column
from sqlalchemy.sql import func

from mbmmi.db import create_engine_readwrite

logger = logging.getLogger(__name__)


class Base(MappedAsDataclass, DeclarativeBase):
    pass


class Status(IntEnum):
    """ユーザ状態Enum"""

    ENABLE = 0
    DISABLE = 1


class User(Base):
    """ユーザテーブル"""

    __tablename__ = "users"

    def __str__(self):
        return (
            f"{self.user_id}\t{self.login_id}\t{Status(self.status).name}\t"
            f"{self.start_at:%Y-%m-%d %H:%M:%S}\t"
            f"{self.end_at:%Y-%m-%d %H:%M:%S}\t{self.create_at:%Y-%m-%d %H:%M:%S}"
        )

    user_id: Mapped[str] = mapped_column("userId", nullable=False, primary_key=True)
    login_id: Mapped[str] = mapped_column("loginId", nullable=False, primary_key=True)
    digest: Mapped[str] = mapped_column(nullable=False)
    salt: Mapped[str] = mapped_column(nullable=False)
    status: Mapped[int] = mapped_column(nullable=False, default=Status.ENABLE.value)
    start_at: Mapped[datetime] = mapped_column(
        "startAt", nullable=False, default=datetime.min
    )
    end_at: Mapped[datetime] = mapped_column(
        "endAt", nullable=False, default=datetime.max
    )
    create_at: Mapped[datetime] = mapped_column(
        "createAt", nullable=False, default=func.localtimestamp()
    )


def init_user_db(db_path: Path) -> None:
    """User DB 初期化
    - DBファイルがなければ作成
    - User テーブルがなければ作成

    """

    # DB保存先ディレクトリを作成
    db_path.parent.mkdir(parents=True, exist_ok=True)

    # DBとUserテーブルを作成する
    engine = create_engine_readwrite(db_path)
    Base.metadata.create_all(bind=engine, tables=[User.__table__])

    logger.info(f"[Initialized UserDB] {db_path}")
    return None
