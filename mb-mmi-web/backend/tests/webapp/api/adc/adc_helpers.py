from subprocess import CompletedProcess

from sqlalchemy import text


def create_models_table(conn):
    # 長いSQLをリンターを満足させるために複数の短い文字列に分割
    conn.execute(
        text(
            'CREATE TABLE IF NOT EXISTS "Models" ('
            '"modelName" TEXT PRIMARY KEY, '
            "type TEXT, "
            '"createdDate" INTEGER, '
            '"datasetName" TEXT, '
            '"lastModifiedDate" INTEGER, '
            "status INTEGER)"
        )
    )


def insert_model_row(conn, name, dataset, lm=0, created=1, status=2):
    conn.execute(
        text(
            'INSERT INTO "Models" ("modelName", type, "createdDate", '
            '"datasetName", "lastModifiedDate", status) '
            "VALUES (:n, :t, :c, :d, :l, :s)"
        ),
        {
            "n": name,
            "t": "ADC",
            "c": created,
            "d": dataset,
            "l": lm,
            "s": status,
        },
    )


def make_completed_process(
    returncode: int = 0, stdout: bytes = b"", stderr: bytes = b""
) -> CompletedProcess[bytes]:
    """テスト用のCompletedProcessオブジェクトを生成"""
    return CompletedProcess(
        args=[], returncode=returncode, stdout=stdout, stderr=stderr
    )
