import sys
from collections.abc import Sequence
from json import loads

import click
from pydantic import ValidationError

from mbmmi.env import Settings
from mbmmi.recipe import Common, JobType
from mbmmi.recipe.adc import ensure_adc_compatibility
from mbmmi.recipe.mode import Mode
from mbmmi.recipe_cli.merge import merge
from mbmmi.result import ResultPath

EXIT_CODE_VALIDATION_ERROR_COMMON = 3
EXIT_CODE_VALIDATION_ERROR_MODE = 4


@click.group()
def recipe_cli():
    pass


@recipe_cli.command()
@click.argument("dir_path", type=click.Path(exists=True))
def validate_all(dir_path: str):
    result_path = ResultPath(dir_path)
    recipe_path = result_path.recipe()
    with open(recipe_path.common()) as f:
        common_json = loads(f.read())

    try:
        common = Common.model_validate(common_json)
    except ValidationError as e:
        click.echo(f"Failed to decode common JSON: {e}", err=True)
        sys.exit(EXIT_CODE_VALIDATION_ERROR_COMMON)

    if common.job_type == JobType.CAMERA:
        sys.exit(0)

    error_modes: dict[int, ValidationError] = {}
    with open(result_path.area_list()) as area_file:
        areas = loads(area_file.read())

    for area in areas:
        no = int(area["areaNo"])
        with open(recipe_path.mode(no)) as f:
            mode = loads(f.read())

        try:
            Mode.model_validate(mode, context={"common": common})
        except ValidationError as e:
            click.echo(f"Failed to decode mode JSON (Area No = {no}): {e}", err=True)
            error_modes[no] = e

    if len(error_modes) > 0:
        sys.exit(EXIT_CODE_VALIDATION_ERROR_MODE)


@recipe_cli.command()
@click.argument("files", nargs=-1, default=None)
def validate(files: Sequence[str]):
    if len(files) >= 2:
        with open(files[0]) as f:
            common_json = loads(f.read())
        with open(files[1]) as f:
            mode_json = loads(f.read())
    else:
        input_json = loads(input())
        common_json = input_json["common"]
        mode_json = input_json["mode"]
        ensure_adc_compatibility(mode_json)

    try:
        common = Common.model_validate(common_json)
    except ValidationError as e:
        click.echo(f"Failed to decode common JSON: {e}", err=True)
        sys.exit(EXIT_CODE_VALIDATION_ERROR_COMMON)

    if common.job_type == JobType.CAMERA:
        sys.exit(0)

    try:
        Mode.model_validate(mode_json, context={"common": common})
    except ValidationError as e:
        click.echo(f"Failed to decode mode JSON : {e}", err=True)
        sys.exit(EXIT_CODE_VALIDATION_ERROR_MODE)


@recipe_cli.command("merge")
@click.argument("src")
@click.argument("dest")
def cmd_merge(src: str, dest: str):
    merge(src, dest, Settings())


@recipe_cli.command()
def default_common():
    common = Common()
    print(common.model_dump_json(indent=2, by_alias=True))


@recipe_cli.command()
def default_mode():
    mode = Mode()
    print(mode.model_dump_json(indent=2, by_alias=True))


if __name__ == "__main__":
    recipe_cli()
