from typing import Annotated

import anyio
from fastapi import APIRouter, Path
from fastapi.responses import FileResponse, Response
from PIL import Image

from webapp.dependencies import TOOLDataPathDep

router = APIRouter(default_response_class=FileResponse)


@router.get(
    "/{name}/{mfov_no}-{sfov_no}-sem.bmp",
    tags=["images"],
    summary="SEM Image",
)
async def sem_image(
    mfov_no: Annotated[int, Path(gt=0)],
    sfov_no: Annotated[int, Path(gt=0)],
    tool_data_path: TOOLDataPathDep,
):
    return FileResponse(tool_data_path.sem(mfov_no, sfov_no))


@router.get(
    "/{name}/{mfov_no}-{sfov_no}-sem.png",
    tags=["images"],
)
async def thumbnail_sem_image(
    mfov_no: Annotated[int, Path(gt=0)],
    sfov_no: Annotated[int, Path(gt=0)],
    tool_data_path: TOOLDataPathDep,
):
    return FileResponse(tool_data_path.thumbnail(mfov_no, sfov_no))


@router.get(
    "/{name}/{mfov_no}-sprite.png",
    tags=["images"],
    summary="Get mFOV thumbnails as a sprite sheet",
)
async def mfov_sprite_sheet(
    mfov_no: Annotated[int, Path(gt=0)],
    tool_data_path: TOOLDataPathDep,
):
    """
    91枚のサムネイルを10x10グリッド(最後は91枚目のみ)のスプライトシートとして結合.
    """
    from io import BytesIO

    def create_sprite():
        """CPU集約的な画像処理をスレッドで実行"""
        # サムネイルサイズを取得
        first_thumbnail = tool_data_path.thumbnail(mfov_no, 1)
        with Image.open(first_thumbnail) as img:
            thumb_width, thumb_height = img.size

        # 10x10グリッド(91枚)
        cols, rows = 10, 10
        sprite_width = thumb_width * cols
        sprite_height = thumb_height * rows

        sprite = Image.new("RGB", (sprite_width, sprite_height), (0, 0, 0))

        for sfov_no in range(1, 92):
            thumbnail_path = tool_data_path.thumbnail(mfov_no, sfov_no)
            try:
                with Image.open(thumbnail_path) as thumb:
                    x = ((sfov_no - 1) % cols) * thumb_width
                    y = ((sfov_no - 1) // cols) * thumb_height
                    sprite.paste(thumb, (x, y))
            except FileNotFoundError:
                # サムネイルが存在しない場合はスキップ
                continue

        # メモリ上でPNGに変換
        buffer = BytesIO()
        sprite.save(buffer, format="PNG", optimize=False, compress_level=3)
        buffer.seek(0)
        return buffer.getvalue()

    # 画像処理を別スレッドで実行
    content = await anyio.to_thread.run_sync(create_sprite)

    return Response(content=content, media_type="image/png")
