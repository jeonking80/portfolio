"""Build the dedicated 2-page A4 meligo-store portfolio PDF and run layout/link/content checks."""

from __future__ import annotations

import pathlib
import re
import subprocess
import sys
import zlib

from playwright.sync_api import sync_playwright

ROOT_DIR = pathlib.Path(__file__).resolve().parent.parent.parent
SRC_HTML = ROOT_DIR / "src" / "meligo-store" / "meligo-asset-store-portfolio.html"
WEB_HTML = ROOT_DIR / "docs" / "meligo-store" / "index.html"
OUT_PDF = ROOT_DIR / "docs" / "meligo-store" / "pdfs" / "meligo-asset-store-portfolio.pdf"

REQUIRED_URI = "https://jeonking80.github.io/portfolio/meligo-store/"

FORBIDDEN_RE = re.compile(
    r"사람인|saramin|2쪽|2page|-2p|5대|7대|종합\s*PDF|3사\s*백업|개인정보\s*0|마이그레이션\s*112|마이그레이션\s*18|1,126개|E2E\s*파일\s*58|필더세임\s*스토어",
    re.I,
)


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
            uris.add(u.decode("utf-8", errors="ignore"))
    return uris


def get_pdf_pages(pdf_path: pathlib.Path) -> int:
    info = subprocess.check_output(["pdfinfo", str(pdf_path)], text=True)
    m = re.search(r"^Pages:\s*(\d+)$", info, re.M)
    if not m:
        raise RuntimeError(f"Could not parse page count from pdfinfo:\n{info}")
    return int(m.group(1))


def get_pdf_text(pdf_path: pathlib.Path) -> str:
    return subprocess.check_output(["pdftotext", str(pdf_path), "-"], text=True)


def check_forbidden(label: str, text: str) -> None:
    hits = sorted({m.group(0) for m in FORBIDDEN_RE.finditer(text)})
    if hits:
        raise RuntimeError(f"Forbidden term(s) found in {label}: {hits}")


def main() -> int:
    OUT_PDF.parent.mkdir(parents=True, exist_ok=True)
    if not SRC_HTML.is_file():
        raise FileNotFoundError(f"Missing PDF source HTML: {SRC_HTML}")
    if not WEB_HTML.is_file():
        raise FileNotFoundError(f"Missing web HTML: {WEB_HTML}")

    check_forbidden("WEB_HTML", WEB_HTML.read_text(encoding="utf-8"))
    check_forbidden("SRC_HTML", SRC_HTML.read_text(encoding="utf-8"))

    chrome_bin = pathlib.Path("/usr/bin/google-chrome")
    launch_kwargs: dict[str, object] = {"headless": True}
    if chrome_bin.exists():
        launch_kwargs["executable_path"] = str(chrome_bin)
        launch_kwargs["args"] = ["--no-sandbox"]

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
            page.wait_for_timeout(400)

            if console_errors:
                raise RuntimeError(f"Console errors: {console_errors}")

            audit = page.evaluate(
                """() => {
                    const pages = Array.from(document.querySelectorAll('.page')).map((el, idx) => {
                        const rect = el.getBoundingClientRect();
                        const style = getComputedStyle(el);
                        const padTop = parseFloat(style.paddingTop);
                        const padBot = parseFloat(style.paddingBottom);
                        const footer = el.querySelector('.page-footer');
                        const children = Array.from(el.children).filter(c => c !== footer);
                        const lastContent = children[children.length - 1];
                        const contentBottom = lastContent ? lastContent.getBoundingClientRect().bottom - rect.top : 0;
                        const footerTop = footer ? footer.getBoundingClientRect().top - rect.top : rect.height - padBot;
                        const available = footerTop - padTop;
                        const used = contentBottom - padTop;
                        return {
                            page: idx + 1,
                            scrollHeight: Math.round(el.scrollHeight),
                            clientHeight: Math.round(el.clientHeight),
                            overflowY: el.scrollHeight > el.clientHeight + 1,
                            scrollWidth: Math.round(el.scrollWidth),
                            clientWidth: Math.round(el.clientWidth),
                            overflowX: el.scrollWidth > el.clientWidth + 1,
                            fillPct: Number(((used / Math.max(available, 1)) * 100).toFixed(1)),
                            gapToFooterPx: Math.round(footerTop - contentBottom),
                        };
                    });
                    const flows = Array.from(document.querySelectorAll('.flow-strip')).map((el, idx) => ({
                        card: idx + 1,
                        clipped: el.scrollWidth > el.clientWidth + 1,
                        scrollWidth: el.scrollWidth,
                        clientWidth: el.clientWidth,
                    }));
                    return { pages, flows };
                }"""
            )

            print(f"[AUDIT] pages={audit['pages']}")
            print(f"[AUDIT] flows={audit['flows']}")

            if len(audit["pages"]) != 2:
                raise RuntimeError(f"Expected exactly 2 .page elements, got {len(audit['pages'])}")
            overflows = [x for x in audit["pages"] if x["overflowY"] or x["overflowX"]]
            if overflows:
                raise RuntimeError(f"Page overflow detected: {overflows}")
            clipped_flows = [x for x in audit["flows"] if x["clipped"]]
            if clipped_flows:
                raise RuntimeError(f"Clipped flow-strip detected: {clipped_flows}")

            page.pdf(
                path=str(OUT_PDF),
                format="A4",
                print_background=True,
                margin={"top": "0", "right": "0", "bottom": "0", "left": "0"},
            )
        finally:
            browser.close()

    page_count = get_pdf_pages(OUT_PDF)
    print(f"[PDF] path={OUT_PDF} size={OUT_PDF.stat().st_size} bytes pages={page_count}")
    if page_count != 2:
        raise RuntimeError(f"Expected PDF page count 2, got {page_count}")

    uris = extract_uris(OUT_PDF)
    print(f"[URIS] {sorted(uris)}")
    if REQUIRED_URI not in uris:
        raise RuntimeError(f"Missing required URI {REQUIRED_URI} in PDF: {sorted(uris)}")
    bad_anchors = [u for u in uris if re.search(r"#p[1-5]\b", u)]
    if bad_anchors:
        raise RuntimeError(f"Unexpected internal anchor URI(s) in PDF: {bad_anchors}")

    pdf_text = get_pdf_text(OUT_PDF)
    check_forbidden("PDF_TEXT", pdf_text)
    if "상세 보기" in pdf_text:
        raise RuntimeError("Dead '상세 보기' text found in generated PDF!")

    print("[OK] All checks passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
