from mbmmi.model import ModelList


def test_search_models(tmp_path):
    (tmp_path / "AAA").mkdir()
    (tmp_path / "aAa").mkdir()
    (tmp_path / "aaa").write_bytes(b"")
    (tmp_path / ".AAA").mkdir()

    assert ModelList(tmp_path).search("AAA").to_list() == ["AAA", "aAa"]


def test_search_models_notfound(tmp_path):
    assert ModelList(tmp_path / "AAA").search().to_list() == []
