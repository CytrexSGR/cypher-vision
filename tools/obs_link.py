"""obs-websocket v5 for the setup page: one short connection per click. Messages for people, never with the password."""
import base64, hashlib, json

from websockets.sync.client import connect

SOURCE = "Cypher Vision"
OFF = "OBS is not answering. Open OBS, then Tools → WebSocket Server Settings → tick “Enable WebSocket server”."
BADPW = "OBS refused the password. In OBS: Tools → WebSocket Server Settings → Show Connect Info, copy the password and save it here."

class ObsError(Exception):
    pass

def _hash(s):
    return base64.b64encode(hashlib.sha256(s.encode()).digest()).decode()

class Obs:
    def __init__(self, host, port, password="", timeout=3):
        self.host, self.port, self.password, self.timeout, self.n = host, port, password, timeout, 0

    def __enter__(self):
        host = f"[{self.host}]" if ":" in self.host else self.host
        try:
            self.ws = connect(f"ws://{host}:{self.port}", subprotocols=["obswebsocket.json"], open_timeout=self.timeout, max_size=4 << 20)
            hello = json.loads(self.ws.recv(timeout=self.timeout))["d"]
        except Exception:
            raise ObsError(OFF) from None
        ident, auth = {"rpcVersion": 1, "eventSubscriptions": 0}, hello.get("authentication")
        if auth:
            if not self.password:
                raise ObsError("OBS asks for a password. In OBS: Tools → WebSocket Server Settings → Show Connect Info.")
            ident["authentication"] = _hash(_hash(self.password + auth["salt"]) + auth["challenge"])
        try:
            self.ws.send(json.dumps({"op": 1, "d": ident}))
            if json.loads(self.ws.recv(timeout=self.timeout))["op"] != 2:
                raise ValueError
        except Exception:
            raise ObsError(BADPW if auth else OFF) from None
        return self

    def __exit__(self, *a):
        self.ws.close()

    def ask(self, kind, data=None, must=True):
        """the response data; a refused request raises, or gives None with must=False"""
        self.n += 1
        try:
            self.ws.send(json.dumps({"op": 6, "d": {"requestType": kind, "requestId": str(self.n), "requestData": data or {}}}))
            while True:
                m = json.loads(self.ws.recv(timeout=10))
                if m["op"] == 7 and m["d"]["requestId"] == str(self.n):
                    break
        except Exception:
            raise ObsError("OBS stopped answering. Look at OBS, then try again.") from None
        if not m["d"]["requestStatus"]["result"]:
            if not must:
                return None
            raise ObsError("OBS could not do that. Look at OBS for an open dialog or a missing stream setting, then try again.")
        return m["d"].get("responseData") or {}

    def state(self):
        s = self.ask("GetSceneList")
        rec = self.ask("GetRecordStatus", must=False)
        return {"scenes": [x["sceneName"] for x in reversed(s["scenes"])], "current": s.get("currentProgramSceneName", ""),
                "streaming": bool(self.ask("GetStreamStatus")["outputActive"]), "recording": bool(rec and rec["outputActive"])}

    def add_stage(self, scene, url, width, height, fps):
        """the browser source in <scene>: made once, afterwards updated and reused"""
        settings = {"url": url, "width": width, "height": height, "fps": fps, "fps_custom": True}
        if self.ask("GetInputSettings", {"inputName": SOURCE}, must=False) is None:
            self.ask("CreateInput", {"sceneName": scene, "inputName": SOURCE, "inputKind": "browser_source", "inputSettings": settings})
            return
        self.ask("SetInputSettings", {"inputName": SOURCE, "inputSettings": settings})
        if all(i["sourceName"] != SOURCE for i in self.ask("GetSceneItemList", {"sceneName": scene})["sceneItems"]):
            self.ask("CreateSceneItem", {"sceneName": scene, "sourceName": SOURCE})
