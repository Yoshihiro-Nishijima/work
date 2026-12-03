"""

"""
import json


class ObjectLike(dict):
    __getattr__ = dict.get


class jsonReader:
    def __init__(self):
        """construct"""

    def loadJson(self, path, objectClass=None):
        try:
            with open(path) as f:
                return json.load(f, object_hook=objectClass)
        except FileNotFoundError:
            return None
        except json.JSONDecodeError:
            raise

    def loadJsonFromData(self, jsontxt):
        return json.loads(jsontxt, object_hook=ObjectLike)

    def loadJsonToDict(self, path):
        return self.loadJson(path, ObjectLike)
