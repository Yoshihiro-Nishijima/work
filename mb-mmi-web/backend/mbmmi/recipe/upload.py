from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    model_validator,
)


class UmMarkerError(ValueError):
    def __init__(self) -> None:
        super().__init__('"umMarker" cannot be True when "defectImage" is False')


class Upload(BaseModel):
    model_config = ConfigDict(frozen=True)

    enabled: bool = Field(False)
    server: str = Field("")
    defect_images: bool = Field(False, alias="defectImages")
    um_marker: bool = Field(False, alias="umMarker")

    @model_validator(mode="after")
    def check_um_marker(self) -> "Upload":
        if (not self.defect_images) and self.um_marker:
            raise UmMarkerError
        return self
