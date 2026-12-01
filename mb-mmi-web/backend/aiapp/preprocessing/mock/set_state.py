import random

# 前処理でいくつかエラーを発生させる場合はTrue
SHOULD_HAS_ERROR = False


def choice_state() -> bool:
    return random.choice([True, False])


def all_success() -> bool:
    return True


if SHOULD_HAS_ERROR:
    set_state = choice_state
else:
    set_state = all_success
