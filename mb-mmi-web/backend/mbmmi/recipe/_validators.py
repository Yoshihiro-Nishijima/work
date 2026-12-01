from collections.abc import Collection
from typing import Any, Callable, Optional

from pydantic import (
    BaseModel,
    ValidationError,
    ValidationInfo,
    ValidatorFunctionWrapHandler,
)

from .common import JobType


def check_job_type_plain(
    model: type[BaseModel],
    job_types: Collection[JobType],
    v: dict[str, Any],
    info: ValidationInfo,
) -> Any:
    if not info.context:
        return model.model_validate(v)

    common = info.context.get("common")

    if not common:
        return model.model_validate(v, context=info.context)

    try:
        return model.model_validate(v, context=info.context)
    except ValidationError:
        # 値が必要なJob Typeはバリデーションエラーを発生させる
        if common.job_type in job_types:
            raise

    # 値をファイルに保存したいので、そのまま返す
    return v


def check_job_type_wrap(
    job_types: Collection[JobType],
    v: Any,
    handler: ValidatorFunctionWrapHandler,
    info: ValidationInfo,
    extra_validator: Optional[Callable[[Any, ValidationInfo], Any]] = None,
) -> Any:
    if not info.context:
        return handler(v)

    common = info.context.get("common")

    if not common:
        return handler(v)

    try:
        value = handler(v)
    except ValidationError:
        # 値が必要なJob Typeはバリデーションエラーを発生させる
        if common.job_type in job_types:
            raise
        return v

    # JobType が対象なら追加バリデーションを実行
    if extra_validator and common.job_type in job_types:
        return extra_validator(value, info)

    # 値をファイルに保存したいので、そのまま返す
    return value
