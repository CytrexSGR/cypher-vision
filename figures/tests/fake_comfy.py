"""A stand-in for the ComfyUI HTTP API, so the client tools can be tested without a GPU."""
import contextlib, json, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


@contextlib.contextmanager
def serve():
    graphs = []

    class H(BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def send(self, data):
            body = data if isinstance(data, bytes) else json.dumps(data).encode()
            self.send_response(200); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)

        def do_POST(self):
            body = self.rfile.read(int(self.headers["Content-Length"]))
            if self.path == "/prompt":
                graphs.append(json.loads(body)["prompt"]); return self.send({"prompt_id": "1"})
            self.send({"name": "up.png"})

        def do_GET(self):
            if self.path.startswith("/history"):
                kind = "3d" if any(v["class_type"] == "SaveGLB" for v in graphs[-1].values()) else "images"
                return self.send({"1": {"outputs": {"9": {kind: [{"filename": "f.glb" if kind == "3d" else "f.png", "subfolder": "", "type": "output"}]}}, "status": {"status_str": "success"}}})
            self.send(b"data")

    s = ThreadingHTTPServer(("127.0.0.1", 0), H)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    try:
        yield f"http://127.0.0.1:{s.server_address[1]}", graphs
    finally:
        s.shutdown(); s.server_close()
