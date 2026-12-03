from enum import StrEnum
from typing import Any, Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    PositiveInt,
    ValidationError,
    ValidationInfo,
    ValidatorFunctionWrapHandler,
    field_validator,
    model_validator,
)
from pydantic_core import InitErrorDetails

from .design import Design, DesignType
from .design.imported import LayerOrder
from .upload import Upload


class JobType(StrEnum):
    CAMERA = "Camera"
    MATCHING = "Matching"
    TRAINABLE_D2DB = "Trainable D2DB"
    TRAINABLE_D2D = "Trainable D2D"
    D2D = "D2D"
    C2C = "C2C"
    D2G = "D2G"


class Common(BaseModel):
    model_config = ConfigDict(frozen=True, populate_by_name=True)

    fileid: Literal["MB-MMI-Common"] = Field("MB-MMI-Common", alias="fileID")
    version: PositiveInt = 1
    revision: PositiveInt = 1
    comment: str = Field("", max_length=40, pattern=r"^[-_a-zA-Z0-9]*$")
    job_type: JobType = Field(JobType.CAMERA, alias="jobType")
    num_defects: PositiveInt = Field(100, le=100, alias="numDefects")
    design: Design = Field(default_factory=Design)
    output_design_based_defect_coords: bool = Field(
        False, alias="outputDesignBasedDefectCoords"
    )
    upload: list[Upload] = Field([], max_length=2)

    @model_validator(mode="before")
    @classmethod
    def init_model(cls, v: Any):
        """初期化処理

        - __init__ を使用すると、バリデータへcontext が渡せないのでこちらで初期化する

        Args:
            cls (Common): Commonクラス定義
            v (Any): Commonインスタンス

        Returns:
            _type_: _description_
        """
        # 最新バージョンに固定する
        if isinstance(v.get("version"), int):
            v["version"] = cls.model_fields["version"].get_default()

        # 最新リビジョンに固定する
        if isinstance(v.get("revision"), int):
            v["revision"] = cls.model_fields["revision"].get_default()

        return v

    @property
    def has_defect_inspection(self) -> bool:
        return self.job_type not in (JobType.CAMERA, JobType.MATCHING)

    def design_layer_order(self) -> LayerOrder | None:
        match self.job_type:
            case JobType.MATCHING | JobType.TRAINABLE_D2DB:
                pass
            case JobType.TRAINABLE_D2D | JobType.D2D | JobType.C2C if (
                self.design.enabled
            ):
                pass
            case _:
                return None

        return (
            LayerOrder(self.design.design_layer)
            if self.design.design_type == DesignType.IMPORTED
            else None
        )

    # noinspection PyNestedDecorators
    @field_validator("num_defects", mode="wrap")
    @classmethod
    def check_num_defects(
        cls, v: Any, handler: ValidatorFunctionWrapHandler, info: ValidationInfo
    ) -> Any:
        try:
            return handler(v)
        except ValidationError:
            # 値が必要なJob Typeはバリデーションエラーを発生させる
            if info.data.get("job_type") not in (JobType.MATCHING, JobType.CAMERA):
                raise

        # 値をファイルに保存したいので、そのまま返す
        return Design.model_construct(v)

    # noinspection PyNestedDecorators
    @field_validator("design", mode="wrap")
    @classmethod
    def check_design(
        cls, v: Any, handler: ValidatorFunctionWrapHandler, info: ValidationInfo
    ) -> Any:
        # Pydantic 3.9以降で、discriminated unionに"plain"のバリデータを使用したとき
        # Common().model_dump_json()すると、例外が発生する
        #   pydantic_core._pydantic_core.PydanticSerializationError:
        #     Error serializing to JSON:
        #       AttributeError: 'dict' object has no attribute 'root'
        try:
            return handler(v)
        except ValidationError:
            # 値が必要なJob Typeはバリデーションエラーを発生させる
            match info.data.get("job_type"):
                case JobType.MATCHING | JobType.TRAINABLE_D2DB:
                    raise
                case JobType.TRAINABLE_D2D | JobType.D2D | JobType.C2C if (
                    v.get("enabled") is True
                ):
                    raise

        # 値をファイルに保存したいので、そのまま返す
        return Design.model_construct(v)

    @field_validator("upload")
    @classmethod
    def check_upload(
        cls,
        v: list[Upload],
        info: ValidationInfo,
    ) -> list[Upload]:
        """upload バリデータ

        - uploadが有効な場合 serverが info.context[upload_servers]に含まれていること<br>
        - upload_serversはupload.jsonで定義

        Args:
            v (list[Upload]): 入力値
            info (ValidationInfo): バリデーションに関する情報
        Returns:
            list[Upload] アップロード情報
        """

        if not info.context or "upload_servers" not in info.context:
            return v

        errors = []

        server_list = info.context.get("upload_servers", []) if info.context else []
        for index, upload in enumerate(v):
            if not upload.enabled:
                continue
            server = upload.server
            if not server:
                # server未指定
                errors.append(
                    InitErrorDetails(
                        type="value_error",
                        loc=(index,),
                        input=upload,
                        ctx={"error": f"server is required. in {server_list}"},
                    )
                )
                continue
            if server not in server_list:
                # 不正server指定
                errors.append(
                    InitErrorDetails(
                        type="value_error",
                        loc=(index,),
                        input=upload,
                        ctx={"error": f"{server} is not in {server_list}"},
                    )
                )

        if errors:
            raise ValidationError.from_exception_data("upload", errors)

        return v
