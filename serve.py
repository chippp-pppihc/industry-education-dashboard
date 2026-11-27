"""Serve the bundled dashboard using only the Python standard library."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse
import sys
import threading
import webbrowser


def main():
    parser = argparse.ArgumentParser(description="Local dashboard server")
    parser.add_argument("--port", type=int, default=8768)
    parser.add_argument("--open", action="store_true", help="Open the default browser")
    args = parser.parse_args()
    if not 1 <= args.port <= 65535:
        parser.error("Port must be between 1 and 65535.")
    directory = Path(__file__).resolve().parent / "dist"
    if not (directory / "index.html").is_file():
        parser.error("dist/index.html is missing. Extract the entire ZIP first.")
    handler = partial(SimpleHTTPRequestHandler, directory=str(directory))
    try:
        server = ThreadingHTTPServer(("127.0.0.1", args.port), handler)
    except OSError as exc:
        print("Cannot start the server: " + str(exc), file=sys.stderr)
        print("Try another --port value, for example 8888.", file=sys.stderr)
        return 1
    url = "http://127.0.0.1:" + str(args.port) + "/data.html"
    print("Local dashboard: " + url, flush=True)
    print("Press Ctrl+C to stop. Keep this window open while viewing.", flush=True)
    if args.open:
        opener = threading.Timer(0.3, webbrowser.open, args=(url,))
        opener.daemon = True
        opener.start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
