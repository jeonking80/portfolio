"""Build the 2-page A4 wms-lite.pdf and verify layout, images, page count, and links."""

from __future__ import annotations

import pathlib
import re
import subprocess
import sys

from playwright.sync_api import sync_playwright

ROOT_DIR = pathlib.Path(__file__).resolve().parent.parent.parent
SRC_HTML = ROOT_DIR / "src" / "wms-lite" / "wms-lite-portfolio.html"
OUT_PDF = ROOT_DIR / "docs" / "pdfs" / "wms-lite.pdf"

EXPECTED_URIS = {
    "https://github.com/jeonking80/portfolio/tree/main/WMS",
    "https://drive.google.com/file/d/1-YvkuorrMYQOaOQkMk6DwNKEiM2UMlZ_/view?usp=drivesdk",
    "https://wms-saa-s-platform.vercel.app/dashboard/v2",
}


def main() -> int:
    chrome = next(
        (p for p in ("/opt/pw-browsers/chromium", "/usr/bin/google-chrome") if pathlib.Path(p).exists()),
        None,
    )
    kwargs: dict[str, object] = {"headless": True, "args": ["--no-sandbox"]}
    if chrome:
        kwargs["executable_path"] = chrome
    with sync_playwright() as p:
        browser = p.chromium.launch(**kwargs)
        try:
            page = browser.new_page(viewport={"width": 794, "height": 1123})
            page.goto(SRC_HTML.as_uri(), wait_until="networkidle")
            page.evaluate("() => document.fonts.ready")
            audit = page.evaluate(
                """() => ({
                    font: document.fonts.check('12px "Pretendard Variable"', '가'),
                    images: [...document.images].every(i => i.complete && i.naturalWidth > 0),
                    pages: [...document.querySelectorAll('.page')].map(el => {
                        const s = el.querySelector('.stack'), kids = [...s.children].map(k => k.getBoundingClientRect());
                        return { over: el.scrollHeight - el.clientHeight, overX: el.scrollWidth - el.clientWidth,
                                 minGap: Math.round(Math.min(...kids.slice(1).map((r, i) => r.top - kids[i].bottom))) };
                    }),
                })"""
            )
            print("[AUDIT]", audit)
            if not audit["font"] or not audit["images"] or len(audit["pages"]) != 2:
                raise RuntimeError("Font, image, or page check failed")
            if any(x["over"] > 0 or x["overX"] > 0 or x["minGap"] < 6 for x in audit["pages"]):
                raise RuntimeError("Page content is too tight or overflows")
            page.pdf(path=str(OUT_PDF), prefer_css_page_size=True, print_background=True)
        finally:
            browser.close()

    info = subprocess.check_output(["pdfinfo", str(OUT_PDF)], text=True)
    if not re.search(r"^Pages:\s*2$", info, re.M):
        raise RuntimeError(info)
    uris = {u.decode() for u in re.findall(rb"/URI \((.*?)\)", OUT_PDF.read_bytes())}
    if uris != EXPECTED_URIS:
        raise RuntimeError(f"Unexpected links: {uris ^ EXPECTED_URIS}")
    print(f"[OK] {OUT_PDF.name}: 2 pages, {len(uris)} links, {OUT_PDF.stat().st_size} bytes")
    return 0


if __name__ == "__main__":
    sys.exit(main())
