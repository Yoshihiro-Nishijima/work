from pydantic import BaseModel, Field


class TrainingModelRecord(BaseModel):
    """学習モデルレコード"""

    model_name: str = Field(..., alias="modelName", description="モデル名")
    generation_name: str = Field(..., alias="generationName", description="世代名")
    type: str = Field(..., description="トレーニングタイプ")
    execution_date: int = Field(
        ..., alias="executionDate", description="学習実行日時(Unix時間)"
    )
    dir_path: str = Field(..., alias="dirPath", description="作業ディレクトリパス")
    lock: int = Field(..., description="モデルロック数")
    status: int = Field(..., description="モデルの状態")
    job_type: str = Field(..., alias="jobType", description="ジョブタイプ")
    process_time: int = Field(..., alias="processTime", description="学習処理時間(秒)")
    error: str | None = Field(..., description="エラーメッセージ")
    image_num: int = Field(..., alias="imageNum", description="学習対象画像枚数")
    recipe: str = Field(..., description="レシピ")
    result_name: str = Field(..., alias="resultName", description="Result名")


class TrainingModelPage(BaseModel):
    """学習Model一覧用"""

    total: int = Field(..., description="総レコード件数")
    trainings: list[TrainingModelRecord] = Field(
        ..., description="条件に合致するモデルのレコード"
    )
