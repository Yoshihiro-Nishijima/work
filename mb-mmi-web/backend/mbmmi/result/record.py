from typing import NotRequired, TypedDict

ResultRecord = TypedDict(
    "ResultRecord",
    {
        "toolData": str,
        "class": str,
        "imageNum": int,
        "numTargets": NotRequired[int],
        "defectCount": int,
        "defectDensity": float,
        "waferId": NotRequired[str | None],
    },
)