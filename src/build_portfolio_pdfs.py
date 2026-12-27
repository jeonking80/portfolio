"""Build print-ready A4 portfolio PDFs and verify URIs, overflow, page counts, and forbidden terms."""

from __future__ import annotations

import pathlib
import re
import shutil
import subprocess
import sys
import zlib

from playwright.sync_api import sync_playwright

ROOT_DIR = pathlib.Path(__file__).resolve().parent.parent
SRC_DIR = ROOT_DIR / "src"
PDF_DIR = ROOT_DIR / "docs" / "pdfs"

EXPECTED_OVERVIEW_URIS = [
    "https://jeonking80.github.io/portfolio/",
    "https://github.com/jeonking80",
    "https://jeonking80.github.io/portfolio/pdfs/it-ops-lab.pdf",
    "https://jeonking80.github.io/portfolio/pdfs/qc-trace.pdf",
    "https://jeonking80.github.io/portfolio/pdfs/wms-lite.pdf",
    "https://jeonking80.github.io/portfolio/pdfs/hmi-mes.pdf",
    "https://jeonking80.github.io/portfolio/pdfs/tradeflow-ai.pdf",
    "https://jeonking80.github.io/corp-it-ops-lab/",
    "https://jeonking80.github.io/QC-Trace-Demo/",
    "https://wms-saa-s-platform.vercel.app/portfolio/demo.html",
    "https://hmi-mes.vercel.app/portfolio/demo.html",
    "https://drive.google.com/file/d/1AE4ENLVjhU9wE1WrPfcELbJ_vzBJ5BKd/view?usp=drivesdk",
    "https://github.com/jeonking80/corp-it-ops-lab",
    "https://github.com/jeonking80/QC-Trace-Demo",
    "https://github.com/jeonking80/WMS-SaaS-Platform",
    "https://github.com/jeonking80/HMI-MES",
    "https://github.com/jeonking80/TradeFlow-AI",
]

TARGETS = [
    {
        "html": SRC_DIR / "hmi-mes.html",
        "pdf": PDF_DIR / "hmi-mes.pdf",
        "required_uris": ["https://hmi-mes.vercel.app/portfolio/demo.html"],
        "strict_layout": False,
    },
    {
        "html": SRC_DIR / "qc-trace.html",
        "pdf": PDF_DIR / "qc-trace.pdf",
        "required_uris": [
            "https://jeonking80.github.io/QC-Trace-Demo/",
            "https://github.com/jeonking80/QC-Trace-Demo",
        ],
        "strict_layout": False,
    },
    {
        "html": SRC_DIR / "portfolio-overview.html",
        "pdf": PDF_DIR / "enterprise-field-systems-portfolio.pdf",
        "required_uris": EXPECTED_OVERVIEW_URIS,
        "strict_layout": True,
    },
]

FORBIDDEN_ALL = re.compile(
    r"사람인|saramin|2쪽|2page|-2p|5대|종합\s*PDF|종합\s*요약|종합\s*안내|PDF\s*바로\s*열기|전우석\s*포트폴리오\s*—",
    re.I,
)
FORBIDDEN_JOBSITE = re.compile(r"사람인|saramin", re.I)


def count_pdf_pages(pdf_path: pathlib.Path) -> int:
    data = pdf_path.read_bytes()
    return len(re.findall(rb"/Type\s*/Page\b", data))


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


def build_all() -> int:
    PDF_DIR.mkdir(parents=True, exist_ok=True)
    chrome_bin = pathlib.Path("/usr/bin/google-chrome")
    launch_kwargs: dict[str, object] = {"headless": True}
    if chrome_bin.exists():
        launch_kwargs["executable_path"] = str(chrome_bin)
        launch_kwargs["args"] = ["--no-sandbox"]

    with sync_playwright() as p:
        browser = p.chromium.launch(**launch_kwargs)
        try:
            for item in TARGETS:
                html_path = item["html"]
                pdf_path = item["pdf"]
                if not html_path.is_file():
                    raise FileNotFoundError(f"Missing HTML input: {html_path}")

                page = browser.new_page()
                console_errors: list[str] = []
                page.on(
                    "console",
                    lambda m: console_errors.append(m.text) if m.type == "error" else None,
                )
                page.goto(html_path.as_uri(), wait_until="networkidle")
                page.wait_for_timeout(400)

                images = page.evaluate(
                    """() => Array.from(document.querySelectorAll('img')).map(i => ({
                        src: i.getAttribute('src')?.slice(0, 80),
                        complete: i.complete,
                        width: i.naturalWidth,
                        height: i.naturalHeight
                    }))"""
                )
                broken = [img for img in images if (not img["complete"]) or img["width"] == 0]
                if broken:
                    raise RuntimeError(f"Broken images in {html_path.name}: {broken}")
                if console_errors:
                    raise RuntimeError(f"Console errors in {html_path.name}: {console_errors}")

                layout_audit = page.evaluate(
                    """() => {
                        const pages = Array.from(document.querySelectorAll('.page')).map((el, idx) => ({
                            page: idx + 1,
                            scrollHeight: el.scrollHeight,
                            clientHeight: el.clientHeight,
                            overflow: el.scrollHeight > el.clientHeight + 1,
                            scrollWidth: el.scrollWidth,
                            clientWidth: el.clientWidth,
                            xOverflow: el.scrollWidth > el.clientWidth + 1
                        }));
                        const flows = Array.from(document.querySelectorAll('.flow-strip')).map((el, idx) => ({
                            card: idx + 1,
                            scrollWidth: el.scrollWidth,
                            clientWidth: el.clientWidth,
                            clipped: el.scrollWidth > el.clientWidth + 1,
                            height: Math.round(el.getBoundingClientRect().height)
                        }));
                        const headers = Array.from(document.querySelectorAll('.card-head')).map((el, idx) => {
                            const title = el.querySelector('.card-title')?.getBoundingClientRect();
                            const btns = el.querySelector('.card-btns')?.getBoundingClientRect();
                            return {
                                card: idx + 1,
                                overlap: Boolean(title && btns && title.right > btns.left - 2)
                            };
                        });
                        return { pages, flows, headers };
                    }"""
                )
                page_overflows = [x for x in layout_audit["pages"] if x["overflow"] or x["xOverflow"]]
                print(f"[LAYOUT] {html_path.name}: pages={layout_audit['pages']}")
                if page_overflows:
                    raise RuntimeError(f"Page overflow in {html_path.name}: {page_overflows}")
                if item["strict_layout"]:
                    bad_flows = [f for f in layout_audit["flows"] if f["clipped"]]
                    bad_heads = [h for h in layout_audit["headers"] if h["overlap"]]
                    print(f"[STRICT] flows={layout_audit['flows']} headers={layout_audit['headers']}")
                    if bad_flows:
                        raise RuntimeError(f"Clipped flow strips in {html_path.name}: {bad_flows}")
                    if bad_heads:
                        raise RuntimeError(f"Header overlap in {html_path.name}: {bad_heads}")

                page.pdf(
                    path=str(pdf_path),
                    format="A4",
                    print_background=True,
                    prefer_css_page_size=True,
                )
                page.close()

                pages = count_pdf_pages(pdf_path)
                found_uris = extract_uris(pdf_path)
                missing = [u for u in item["required_uris"] if u not in found_uris]
                size_kb = pdf_path.stat().st_size / 1024.0
                print(
                    f"[OK] {pdf_path.name}: pages={pages} imgs={len(images)} "
                    f"broken=0 uris={len(found_uris)} missing={len(missing)} size={size_kb:.1f}KB"
                )
                if pages != 2:
                    raise RuntimeError(f"Expected 2 pages for {pdf_path.name}, got {pages}")
                if missing:
                    raise RuntimeError(f"Missing URIs in {pdf_path.name}: {missing}")
        finally:
            browser.close()

    root_copy = ROOT_DIR / "전우석_기업현장시스템_포트폴리오.pdf"
    shutil.copy2(PDF_DIR / "enterprise-field-systems-portfolio.pdf", root_copy)
    print(f"[OK] Copied main PDF to {root_copy.name}")

    # Keep the previously shared GitHub Pages URL alive (Pages cannot redirect a PDF).
    legacy_copy = PDF_DIR / "jeon-wooseok-portfolio-overview.pdf"
    shutil.copy2(PDF_DIR / "enterprise-field-systems-portfolio.pdf", legacy_copy)
    print(f"[OK] Copied main PDF to {legacy_copy.name}")

    owned_text_files = [
        SRC_DIR / "portfolio-overview.html",
        SRC_DIR / "qc-trace.html",
        SRC_DIR / "hmi-mes.html",
        ROOT_DIR / "docs" / "index.html",
        ROOT_DIR / "README.md",
    ]
    for fp in owned_text_files:
        txt = fp.read_text(encoding="utf-8", errors="replace")
        bad = FORBIDDEN_ALL.findall(txt)
        if bad:
            raise RuntimeError(f"Prohibited wording in {fp}: {bad}")
        print(f"[TEXT CLEAN] {fp.relative_to(ROOT_DIR)}: forbidden=0")

    strict_owned_pdfs = {
        "enterprise-field-systems-portfolio.pdf",
        "jeon-wooseok-portfolio-overview.pdf",
        "qc-trace.pdf",
        "hmi-mes.pdf",
        "전우석_기업현장시스템_포트폴리오.pdf",
    }
    all_pdfs = sorted(PDF_DIR.glob("*.pdf")) + [root_copy]
    for pdf in all_pdfs:
        pages = count_pdf_pages(pdf)
        txt = subprocess.check_output(["pdftotext", str(pdf), "-"], text=True, errors="replace")
        if pages != 2:
            raise RuntimeError(f"{pdf.name} has {pages} pages, expected 2")
        bad_job = FORBIDDEN_JOBSITE.findall(txt)
        if bad_job:
            raise RuntimeError(f"Job-site wording in {pdf.name}: {bad_job}")
        if pdf.name in strict_owned_pdfs:
            bad_all = FORBIDDEN_ALL.findall(txt)
            if bad_all:
                raise RuntimeError(f"Prohibited wording in {pdf.name}: {bad_all}")
        print(f"[PDF PASS] {pdf.name}: pages={pages} | clean=True | size={pdf.stat().st_size/1024:.1f}KB")

    return 0


if __name__ == "__main__":
    sys.exit(build_all())
