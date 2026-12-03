from pathlib import PurePath

from fastapi.templating import Jinja2Templates

templates = Jinja2Templates(directory=PurePath(__file__).parent / "templates")
TemplateResponse = templates.TemplateResponse

dist = PurePath(__file__).parents[2].joinpath("frontend", "dist")
index_html = dist / "index.html"
