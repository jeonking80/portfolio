"""Build the 2-page A4 ai-system-demo-hub.pdf and verify layout, pages, URIs, and wording."""

from __future__ import annotations

import pathlib
import re
import subprocess
import sys
import zlib

from playwright.sync_api import sync_playwright

ROOT_DIR = pathlib.Path(__file__).resolve().parent.parent.parent
SRC_HTML = ROOT_DIR / "src" / "ai-system-demo-hub" / "ai-system-demo-hub.html"
OUT_PDF = ROOT_DIR / "docs" / "pdfs" / "ai-system-demo-hub.pdf"

REQUIRED_URIS = [
    # 01
    "https://jeonking80.github.io/portfolio/pdfs/it-ops-lab.pdf",
    "https://drive.google.com/file/d/1wzD9gonIddTuNBe6FIL3fSaOJjJyzUu7/view?usp=drivesdk",
    "https://github.com/jeonking80/corp-it-ops-lab",
    "https://jeonking80.github.io/portfolio/pdfs/qc-trace.pdf",
    "https://drive.google.com/file/d/1pu8pubFH4eOlXEh4JupOygdOmBzM3Ze_/view?usp=drivesdk",
    "https://github.com/jeonking80/QC-Trace-Demo",
    "https://jeonking80.github.io/portfolio/pdfs/wms-lite.pdf",
    "https://drive.google.com/file/d/1-YvkuorrMYQOaOQkMk6DwNKEiM2UMlZ_/view?usp=drivesdk",
    "https://github.com/jeonking80/portfolio/tree/main/WMS",
    "https://jeonking80.github.io/portfolio/pdfs/hmi-mes.pdf",
    "https://drive.google.com/file/d/1g53471ZBH0BxsWQyyBarxEuFO4-pbnA2/view?usp=drivesdk",
    "https://github.com/jeonking80/portfolio/tree/main/HMI-MES",
    "https://jeonking80.github.io/portfolio/pdfs/tradeflow-ai.pdf",
    "https://drive.google.com/file/d/1mzi9GklYZ433kotFdPNf3qRVenlJAI4m/view?usp=drivesdk",
    "https://github.com/jeonking80/TradeFlow-AI",
    "https://jeonking80.github.io/portfolio/",
    "https://jeonking80.github.io/portfolio/pdfs/enterprise-field-systems-portfolio.pdf",
    # 02
    "https://jeonking80.github.io/portfolio/smart-dispatch/pdfs/smart-dispatch-portfolio.pdf",
    "https://github.com/jeonking80/waste-dispatch-demo",
    "https://drive.google.com/file/d/1EFJDXcRR8jW4QZ1QVT9xDvYGHpvqCLzY/view?usp=drivesdk",
    # 03
    "https://jeonking80.github.io/portfolio/pdfs/demandlens-ai.pdf",
    "https://github.com/jeonking80/demandlens-ai",
    "https://drive.google.com/file/d/1t5JPX5Sh3PY6FEB9UJa4TPCQBAMssXqE/view?usp=drivesdk",
    # 04
    "https://jeonking80.github.io/portfolio/pdfs/legal-ai-workspace.pdf",
    "https://github.com/jeonking80/legal-ai-workspace",
    "https://drive.google.com/file/d/1agjylNMrYPKZfYocdaDO18DO8b8SjfUk/view?usp=drivesdk",
    # 05
    "https://jeonking80.github.io/portfolio/pdfs/campus-data-platform.pdf",
    "https://campus-data-platform-lac.vercel.app/",
    "https://github.com/jeonking80/campus-data-platform",
    "https://drive.google.com/file/d/1ym655BTc4tasnIhEL9Ey5F22wg7_z7vK/view?usp=drivesdk",
    # 06
    "https://jeonking80.github.io/portfolio/pdfs/porttrust.pdf",
    "https://github.com/jeonking80/PortTrust",
    "https://drive.google.com/file/d/1dYHv-i75bEKVTI4BnKXsO4-NBYT9QJCS/view?usp=drivesdk",
    # 마지막 링크
    "https://jeonking80.github.io/portfolio/ai-agent-cases/#top",
]

FORBIDDEN_JOBSITE = re.compile(r"사람인|saramin", re.I)


def extract_uris(pdf_path: pathlib.Path) -> set[str]:
    raw = pdf_path.read_bytes()
    chunks = [raw]
    for m in re.finditer(rb"stream\r?\n(.*?)\r?\nendstream", raw, flags=re.DOTALL):
        try:
            chunks.append(zlib.decompress(m.group(1)))
        except zlib.error:
            pass
    uris: set[str] = set()
    for chunk in chunks:
        for u in re.findall(rb"/URI\s*\(([^)]+)\)", chunk):
            decoded = re.sub(rb"\\([0-7]{3})", lambda x: bytes([int(x.group(1), 8)]), u)
            uris.add(decoded.decode("utf-8", errors="ignore"))
    return uris


def get_pdf_pages(pdf_path: pathlib.Path) -> int:
    info = subprocess.check_output(["pdfinfo", str(pdf_path)], text=True)
    m = re.search(r"^Pages:\s*(\d+)$", info, re.M)
    if not m:
        raise RuntimeError(f"Could not parse page count from pdfinfo:\n{info}")
    return int(m.group(1))


def main() -> int:
    OUT_PDF.parent.mkdir(parents=True, exist_ok=True)
    if not SRC_HTML.is_file():
        raise FileNotFoundError(f"Missing HTML source: {SRC_HTML}")

    html_text = SRC_HTML.read_text(encoding="utf-8")
    hits = sorted({m.group(0) for m in FORBIDDEN_JOBSITE.finditer(html_text)})
    if hits:
        raise RuntimeError(f"Forbidden term(s) in SRC_HTML: {hits}")

    chrome_bin = pathlib.Path("/usr/bin/google-chrome")
    launch_kwargs: dict[str, object] = {"headless": True}
    if chrome_bin.exists():
        launch_kwargs["executable_path"] = str(chrome_bin)
        launch_kwargs["args"] = ["--no-sandbox", "--disable-dev-shm-usage"]

    with sync_playwright() as p:
        browser = p.chromium.launch(**launch_kwargs)
        try:
            page = browser.new_page()
            console_errors: list[str] = []
            page.on(
                "console",
                lambda m: console_errors.append(m.text) if m.type == "error" else None,
            )
            page.goto(SRC_HTML.as_uri(), wait_until="networkidle")
            page.evaluate("() => document.fonts.ready")
            page.wait_for_timeout(300)

            if console_errors:
                raise RuntimeError(f"Console errors: {console_errors}")

            audit = page.evaluate(
                """() => Array.from(document.querySelectorAll('.page')).map((el, idx) => {
                    const body = el.querySelector('.p-body');
                    const foot = el.querySelector('.footer');
                    return {
                        page: idx + 1,
                        clientH: el.clientHeight,
                        scrollH: el.scrollHeight,
                        overflowY: el.scrollHeight > el.clientHeight + 1,
                        clientW: el.clientWidth,
                        scrollW: el.scrollWidth,
                        overflowX: el.scrollWidth > el.clientWidth + 1,
                        gapPx: Math.round(foot.getBoundingClientRect().top - body.getBoundingClientRect().bottom)
                    };
                })"""
            )
            print(f"[AUDIT] pages={audit}")
            if len(audit) != 2:
                raise RuntimeError(f"Expected 2 .page elements, got {len(audit)}")
            overflows = [x for x in audit if x["overflowY"] or x["overflowX"]]
            if overflows:
                raise RuntimeError(f"Page overflow detected: {overflows}")

            page.pdf(
                path=str(OUT_PDF),
                format="A4",
                print_background=True,
                prefer_css_page_size=True,
                margin={"top": "0", "right": "0", "bottom": "0", "left": "0"},
            )
        finally:
            browser.close()

    pages = get_pdf_pages(OUT_PDF)
    print(f"[PDF] {OUT_PDF.name}: pages={pages} size={OUT_PDF.stat().st_size} bytes")
    if pages != 2:
        raise RuntimeError(f"Expected 2 PDF pages, got {pages}")

    uris = extract_uris(OUT_PDF)
    missing = [u for u in REQUIRED_URIS if u not in uris]
    if missing:
        raise RuntimeError(f"Missing required URIs ({len(missing)}): {missing}")
    print(f"[URIS] verified={len(REQUIRED_URIS)} total_in_pdf={len(uris)}")

    txt = subprocess.check_output(["pdftotext", str(OUT_PDF), "-"], text=True, errors="replace")
    txt_hits = sorted({m.group(0) for m in FORBIDDEN_JOBSITE.finditer(txt)})
    if txt_hits:
        raise RuntimeError(f"Forbidden term(s) in PDF text: {txt_hits}")

    print("[OK] All checks passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
