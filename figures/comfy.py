"""Small ComfyUI client (HTTP API). The server address comes from --server or the COMFY_URL environment variable."""
import json, os, pathlib, time, urllib.error, urllib.parse, urllib.request, uuid
from common import die


def add_server_argument(parser):
    parser.add_argument("--server", default=os.environ.get("COMFY_URL"), help="ComfyUI address, e.g. http://host:8188 (or COMFY_URL)")


class Comfy:
    def __init__(self, url):
        if not url:
            die("no ComfyUI server: pass --server or set COMFY_URL")
        self.url = url.rstrip("/")

    def call(self, path, data=None, headers=None, raw=False):
        req = urllib.request.Request(self.url + path, data=data, headers=headers or {})
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                body = r.read()
        except urllib.error.HTTPError as e:
            die(f"ComfyUI server answered {e.code} on {path}: {e.read().decode(errors='replace')[:2000]}")
        except (urllib.error.URLError, OSError) as e:
            die(f"ComfyUI server not reachable at {self.url}: {getattr(e, 'reason', e)}")
        return body if raw or not body else json.loads(body)

    def free(self):
        """unload the models, for servers that are shared"""
        self.call("/free", json.dumps({"unload_models": True, "free_memory": True}).encode(), {"Content-Type": "application/json"}, raw=True)

    def upload(self, path, name=None):
        p = pathlib.Path(path); name = name or p.name; b = uuid.uuid4().hex
        body = (f"--{b}\r\nContent-Disposition: form-data; name=\"image\"; filename=\"{name}\"\r\nContent-Type: application/octet-stream\r\n\r\n".encode()
                + p.read_bytes() + f"\r\n--{b}\r\nContent-Disposition: form-data; name=\"overwrite\"\r\n\r\ntrue\r\n--{b}--\r\n".encode())
        return self.call("/upload/image", body, {"Content-Type": f"multipart/form-data; boundary={b}"})["name"]

    def run(self, graph, timeout=3600, poll=3):
        """queue a workflow (API format), wait for it -> its outputs by node id"""
        pid = self.call("/prompt", json.dumps({"prompt": graph}).encode(), {"Content-Type": "application/json"})["prompt_id"]
        end = time.time() + timeout
        while time.time() < end:
            h = self.call(f"/history/{pid}")
            if pid in h:
                status = h[pid].get("status", {})
                if status.get("status_str") == "error":
                    die(f"the workflow failed on the server: {json.dumps(status.get('messages', []))[-2000:]}")
                return h[pid]["outputs"]
            time.sleep(poll)
        die(f"no result after {timeout} s (prompt {pid} may still be running)")

    def download(self, item, to):
        data = self.call("/view?" + urllib.parse.urlencode({k: item.get(k, "") for k in ("filename", "subfolder", "type")}), raw=True)
        pathlib.Path(to).parent.mkdir(parents=True, exist_ok=True)
        pathlib.Path(to).write_bytes(data)
        return to


def files_of(outputs):
    """all files named in the outputs of a finished workflow"""
    return [x for node in outputs.values() for v in node.values() if isinstance(v, list) for x in v if isinstance(x, dict) and "filename" in x]
