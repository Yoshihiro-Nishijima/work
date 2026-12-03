"""
FastAPI のAPI仕様(openapiの結果)をHTML出力するスクリプト

下記を元に実装
https://github.com/Redocly/redoc/issues/726

"""

import json
import sys

# loggingと同名モジュールを使用しているため pathの順番を変えないとimportエラーになる
current_path = sys.path.pop(0)
current_path = current_path.replace("/webapp", "")
sys.path.append(current_path)

from webapp.main import app  # noqa: E402

HTML_TEMPLATE = """<!DOCTYPE html>
<html>
<head>
    <meta http-equiv="content-type" content="text/html; charset=UTF-8">
    <title>MB-MMI - ReDoc</title>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="shortcut icon" href="https://fastapi.tiangolo.com/img/favicon.png">
    <style>
        body {
            margin: 0;
            padding: 0;
        }
    </style>
    <style data-styled="" data-styled-version="4.4.1"></style>
</head>
<body>
    <div id="redoc-container"></div>
    <script src="https://cdn.jsdelivr.net/npm/redoc/bundles/redoc.standalone.js">
    </script>
    <script>
        var spec = %s;
        Redoc.init(spec, {}, document.getElementById("redoc-container"));
    </script>
</body>
</html>
"""

if __name__ == "__main__":
    with open("mb-mmi-central-api-docs.html", "w") as fd:
        api_json = json.dumps(app.openapi())
        # このまま RDoc変換をすると $ref mbmmi__recipe__mode__Mode-Output__1
        # の部分でエラーになるので置換
        api_json = api_json.replace(
            '"$ref": "#/components/schemas/mbmmi__recipe__mode__Mode-Output__1"',
            '"ref": "#/components/schemas/mbmmi__recipe__mode__Mode-Output__1"',
        )
        print(HTML_TEMPLATE % api_json, file=fd)
