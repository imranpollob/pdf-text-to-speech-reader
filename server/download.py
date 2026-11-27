"""
Download helper for the Kokoro model files (standard library only).

The files are fetched once, on the first server start, so people don't have to
run curl/wget commands by hand.
"""

import os
import sys
import urllib.request

CHUNK = 1024 * 256


def _fmt_mb(n: int) -> str:
    return f"{n / (1024 * 1024):.0f} MB"


def ensure_file(path: str, url: str) -> None:
    """Download `url` to `path` unless it already exists.

    Writes to `<path>.part` first and renames when complete, so an interrupted
    download is never mistaken for a finished model file.
    """
    if os.path.exists(path):
        return

    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    part = path + ".part"
    name = os.path.basename(path)
    print(f"Downloading {name} (first run only)...", flush=True)

    try:
        with urllib.request.urlopen(url) as response, open(part, "wb") as out:
            total = int(response.headers.get("Content-Length") or 0)
            done = 0
            last_percent = -1
            while True:
                chunk = response.read(CHUNK)
                if not chunk:
                    break
                out.write(chunk)
                done += len(chunk)
                if total:
                    percent = done * 100 // total
                    if percent != last_percent and percent % 5 == 0:
                        last_percent = percent
                        print(
                            f"   {name}: {percent}% ({_fmt_mb(done)} / {_fmt_mb(total)})",
                            flush=True,
                        )
            if total and done != total:
                raise OSError(f"incomplete download: got {done} of {total} bytes")
        os.replace(part, path)
        print(f"Saved {name}", flush=True)
    except Exception:
        # Leave no half-written file behind.
        try:
            os.remove(part)
        except OSError:
            pass
        raise


def ensure_models(model_path: str, model_url: str, voices_path: str, voices_url: str) -> bool:
    """Make sure both model files exist. Returns False (and explains) on failure."""
    try:
        ensure_file(model_path, model_url)
        ensure_file(voices_path, voices_url)
        return True
    except Exception as e:  # network down, disk full, ...
        print(f"\nCould not download the voice model: {e}", file=sys.stderr, flush=True)
        print("   Check your internet connection and start the server again,", flush=True)
        print("   or download the files manually into the server/ folder:", flush=True)
        print(f"     {model_url}", flush=True)
        print(f"     {voices_url}", flush=True)
        return False
