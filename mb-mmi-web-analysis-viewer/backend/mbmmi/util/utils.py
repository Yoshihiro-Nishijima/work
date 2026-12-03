import os
from datetime import datetime, timedelta
from pathlib import Path
from typing import Optional


def make_datetime_directory(
    parent: Path,
    base_date: datetime,
    format: str = "%Y%m%d%H%M%S",
) -> tuple[str, str]:
    """使用可能な日時ディレクトリを作成する

    Args:
        parent (Path): 親ディレクトリ
        base_date (datetime): 基準日時、ディレクトリが作成済みならば
                              n秒後のディレクトリを作成する(最大4秒)
        format (str): ディレクトリ名フォーマット(strftime参照)
    Returns:
        tuple[str,str]: (作成した日時ディレクトリ名,
                         作成した日時ディレクトリのパス)
    """
    count = 0
    max_count = 5
    while count < max_count:
        date_dir = f"{(base_date + timedelta(seconds=count)).strftime(format)}"
        full_path = Path(parent / date_dir)
        try:
            # 別のディレクトリ作成処理との重複を許可しない
            os.makedirs(full_path, exist_ok=False)
            break
        except FileExistsError:
            # 重複発生時はやり直す
            count += 1
    else:
        raise FileExistsError

    return (date_dir, str(full_path))


def get_epoch_seconds(dt: Optional[datetime] = None) -> int:
    """datetimeをエポック秒に変換する(デフォルトは現在日時)

    Args:
        dt (Optional[datetime]): 変換対象の日時。None の場合は現在時刻を使用する。

    Returns:
        int: エポック秒
    """
    if dt is None:
        dt = datetime.now()
    elif dt.tzinfo is not None:
        dt = dt.astimezone()

    return int(dt.timestamp())


def count_files(src_root: Path) -> int:
    """src_root 配下の総ファイル数をカウントする

    ルール:
    - `src_root` 直下のファイルは 1 つずつカウントする
    - `src_root` 直下のディレクトリは再帰的に走査し、その中のファイルをカウントする
    """
    count = 0
    for item in src_root.iterdir():
        if item.is_file():
            count += 1
        elif item.is_dir():
            for _root, _dirs, files in os.walk(item):
                count += len(files)
    return count
