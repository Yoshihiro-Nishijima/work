import os
from pathlib import Path

import orjson
from fastapi import status
from fastapi.testclient import TestClient

from mbmmi.env import Settings
from webapp.dependencies import aget_settings
from webapp.main import app

client = TestClient(app)


DEFECT_DISPLAY_TXT = """[
  {
    "name": "Missing",
    "color": "#ff0000"
  },
  {
    "name": "Necking",
    "color": "#00ff00"
  },
  {
    "name": "Bridging",
    "color": "#0000ff"
  }
]"""

UPLOAD_CONF_TXT = """{
  "version": "1.8",
  "servers": [
    {
      "name": "name",
      "address": "address",
      "dir": "dir"
    },
    {
      "name": "Server",
      "address": "127.0.0.1",
      "dir": "/data"
    }
  ]
}"""


def test_get_defect_display(tmp_path):
    config_dir = tmp_path / "mb/config"
    app.dependency_overrides[aget_settings] = lambda: Settings(
        config_dir=Path(config_dir)
    )

    os.makedirs(config_dir, exist_ok=True)
    with open(config_dir / "defect-display.json", "w") as f:
        f.write(DEFECT_DISPLAY_TXT)

    try:
        response = client.get("/api/config/defect-display")
        assert response.is_success
        assert response.json() == orjson.loads(DEFECT_DISPLAY_TXT)
    finally:
        app.dependency_overrides = {}


def test_put_defect_display(tmp_path):
    config_dir = tmp_path / "mb/config"
    app.dependency_overrides[aget_settings] = lambda: Settings(
        config_dir=Path(config_dir)
    )

    os.makedirs(config_dir, exist_ok=True)
    with open(config_dir / "defect-display.json", "w") as f:
        f.write(DEFECT_DISPLAY_TXT)

    try:
        response = client.put("/api/config/defect-display", content=DEFECT_DISPLAY_TXT)
        assert response.is_success

        with open(config_dir / "defect-display.json") as f:
            assert f.read() == DEFECT_DISPLAY_TXT
    finally:
        app.dependency_overrides = {}


def test_get_upload_conf(tmp_path):
    config_dir = tmp_path / "mb/config"
    app.dependency_overrides[aget_settings] = lambda: Settings(
        config_dir=Path(config_dir)
    )

    os.makedirs(config_dir, exist_ok=True)
    with open(config_dir / "upload.json", "w") as f:
        f.write(UPLOAD_CONF_TXT)

    try:
        response = client.get("/api/config/upload")
        assert response.is_success
        # JSON構造で比較（インデントの違いを無視）
        assert response.json() == orjson.loads(UPLOAD_CONF_TXT)
    finally:
        app.dependency_overrides = {}


def test_put_upload_conf(tmp_path):
    config_dir = tmp_path / "mb/config"
    app.dependency_overrides[aget_settings] = lambda: Settings(
        config_dir=Path(config_dir)
    )

    os.makedirs(config_dir, exist_ok=True)
    with open(config_dir / "upload.json", "w") as f:
        f.write(UPLOAD_CONF_TXT)

    try:
        new_upload_conf = """{
          "version": "1.8",
          "servers": [
            {
              "name": "name",
              "address": "address",
              "dir": "dir"
            },
            {
              "name": "Server",
              "address": "127.0.0.1",
              "dir": "/data"
            },
            {
              "name": "ServerNew",
              "address": "127.0.0.2",
              "dir": "/data"
            }
          ]
        }"""
        response = client.put("/api/config/upload", content=new_upload_conf)
        assert response.is_success

        with open(config_dir / "upload.json") as f:
            assert orjson.loads(f.read()) == orjson.loads(new_upload_conf)
    finally:
        app.dependency_overrides = {}


def test_put_upload_conf_server_len_valid(tmp_path):
    config_dir = tmp_path / "mb/config"
    app.dependency_overrides[aget_settings] = lambda: Settings(
        config_dir=Path(config_dir)
    )

    os.makedirs(config_dir, exist_ok=True)
    with open(config_dir / "upload.json", "w") as f:
        f.write(UPLOAD_CONF_TXT)

    try:
        new_upload_conf = """{
          "version": "1.8",
          "servers": [
            { "name": "name", "address": "address", "dir": "dir" },
            { "name": "Server", "address": "127.0.0.1", "dir": "/data" },
            { "name": "new3", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new4", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new5", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new6", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new7", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new8", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new9", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new10", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new11", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new12", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new13", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new14", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new15", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new16", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new17", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new18", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new19", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new20", "address": "127.0.0.2", "dir": "/data"}
          ]
        }"""
        response = client.put("/api/config/upload", content=new_upload_conf)
        assert response.is_success

        with open(config_dir / "upload.json") as f:
            assert orjson.loads(f.read()) == orjson.loads(new_upload_conf)
    finally:
        app.dependency_overrides = {}


def test_put_upload_conf_server_len_invalid(tmp_path):
    config_dir = tmp_path / "mb/config"
    app.dependency_overrides[aget_settings] = lambda: Settings(
        config_dir=Path(config_dir)
    )

    os.makedirs(config_dir, exist_ok=True)
    with open(config_dir / "upload.json", "w") as f:
        f.write(UPLOAD_CONF_TXT)

    try:
        new_upload_conf = """{
          "version": "1.8",
          "servers": [
            { "name": "name", "address": "address", "dir": "dir" },
            { "name": "Server", "address": "127.0.0.1", "dir": "/data" },
            { "name": "new3", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new4", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new5", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new6", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new7", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new8", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new9", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new10", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new11", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new12", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new13", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new14", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new15", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new16", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new17", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new18", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new19", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new20", "address": "127.0.0.2", "dir": "/data"},
            { "name": "new21", "address": "127.0.0.2", "dir": "/data"}
          ]
        }"""
        response = client.put("/api/config/upload", content=new_upload_conf)
        assert response.is_error
        assert response.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY

        with open(config_dir / "upload.json") as f:
            assert orjson.loads(f.read()) == orjson.loads(UPLOAD_CONF_TXT)

        print(response.status_code)
    finally:
        app.dependency_overrides = {}


def test_put_upload_conf_server_name_duplicate(tmp_path):
    config_dir = tmp_path / "mb/config"
    app.dependency_overrides[aget_settings] = lambda: Settings(
        config_dir=Path(config_dir)
    )

    os.makedirs(config_dir, exist_ok=True)
    with open(config_dir / "upload.json", "w") as f:
        f.write(UPLOAD_CONF_TXT)

    try:
        new_upload_conf = """{
          "version": "1.8",
          "servers": [
            { "name": "name", "address": "address", "dir": "dir" },
            { "name": "Server", "address": "127.0.0.1", "dir": "/data" },
            { "name": "name", "address": "127.0.0.2", "dir": "/data"}
          ]
        }"""
        response = client.put("/api/config/upload", content=new_upload_conf)
        assert response.is_error
        assert response.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY

        with open(config_dir / "upload.json") as f:
            assert orjson.loads(f.read()) == orjson.loads(UPLOAD_CONF_TXT)
    finally:
        app.dependency_overrides = {}
