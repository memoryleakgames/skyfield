"""Render Skyfield's pictures with headless Edge (Windows):
  images/social-card.png (1200x630 link preview) and images/home-card.png (1200x675, home page card)
  from social/card.html. Icons come from tools/make_icons.py.
Run from anywhere: python tools/make_images.py
"""
import subprocess, sys, tempfile, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EDGE = Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe")


def shot(page, query, out, w, h):
    out.parent.mkdir(parents=True, exist_ok=True)
    if out.exists():
        out.unlink()
    url = (ROOT / page).as_uri() + (("?" + query) if query else "")
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as prof:
        args = [str(EDGE), "--headless", "--disable-gpu", "--hide-scrollbars", f"--user-data-dir={prof}",
                f"--window-size={w},{h}", "--virtual-time-budget=8000", f"--screenshot={out}", url]
        subprocess.run(args, check=True, capture_output=True, timeout=60)
        for _ in range(40):  # Edge may write the file a moment after it returns.
            if out.exists() and out.stat().st_size > 0:
                break
            time.sleep(0.25)
    print("  wrote", out.relative_to(ROOT))


def main():
    if not EDGE.exists():
        sys.exit("Edge not found.")
    shot("social/card.html", "", ROOT / "images" / "social-card.png", 1200, 630)
    shot("social/card.html", "shot", ROOT / "images" / "home-card.png", 1200, 675)


if __name__ == "__main__":
    main()
