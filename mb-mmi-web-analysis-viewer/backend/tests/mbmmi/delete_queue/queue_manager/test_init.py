from unittest.mock import MagicMock

from mbmmi.delete_queue import queue_manager as qm


def test_delete_queue_service_init_sets_valkey_host_port(monkeypatch):
    valkey_config = {"host": "valkey.local", "port": 6380}
    monkeypatch.setattr(
        qm.Settings,
        "load_valkey_config",
        classmethod(lambda cls: valkey_config),
    )

    captured = {}

    def fake_queue_manager(*args, **kwargs):
        captured["kwargs"] = kwargs
        return MagicMock()

    monkeypatch.setattr(qm, "QueueManager", fake_queue_manager)

    qm.DeleteQueueService()

    assert captured["kwargs"]["host"] == "valkey.local"
    assert captured["kwargs"]["port"] == 6380
    assert captured["kwargs"]["key_prefix"] == "del-result"
    assert captured["kwargs"]["score_calculator"] is qm.delete_queue_score_calculator


def test_delete_queue_service_init_respects_explicit_host_port(monkeypatch):
    valkey_config = {"host": "valkey.local", "port": 6380}
    monkeypatch.setattr(
        qm.Settings,
        "load_valkey_config",
        classmethod(lambda cls: valkey_config),
    )

    captured = {}

    def fake_queue_manager(*args, **kwargs):
        captured["kwargs"] = kwargs
        return MagicMock()

    monkeypatch.setattr(qm, "QueueManager", fake_queue_manager)

    qm.DeleteQueueService(host="override.host", port=6399)

    assert captured["kwargs"]["host"] == "override.host"
    assert captured["kwargs"]["port"] == 6399
    assert captured["kwargs"]["key_prefix"] == "del-result"
    assert captured["kwargs"]["score_calculator"] is qm.delete_queue_score_calculator
