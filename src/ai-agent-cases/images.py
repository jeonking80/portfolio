"""docs/ai-agent-cases/img 의 화면 이미지를 만듭니다. 원본은 이 저장소와, 옆 폴더에 내려받은 프로젝트 저장소에 있습니다.
사용법: python3 src/ai-agent-cases/images.py <프로젝트 저장소들이 있는 폴더>"""
import pathlib
import sys

from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parents[2]
REPOS = pathlib.Path(sys.argv[1])
OUT = ROOT / "docs/ai-agent-cases/img"
OUT.mkdir(parents=True, exist_ok=True)
# 이름: (원본, 자를 영역 또는 None)
SHOTS = {
    "legalai": (ROOT / "src/legal-ai/assets/screen_2_qa.png", (0, 40, 1920, 940)),
    "demandlens": (REPOS / "demandlens-ai/docs/images/forecast.png", (0, 0, 1200, 850)),
    "tradeflow": (REPOS / "tradeflow-ai/docs/images/02_case_workspace.png", None),
    "campus": (REPOS / "campus-data-platform/docs/media/dashboard.webp", None),
    "hmi": (ROOT / "HMI-MES/screens/01-monitor-running.png", None),
    "dispatch": (ROOT / "docs/smart-dispatch/assets/crop_act1_ui.png", (24, 48, 1492, 798)),
    "porttrust": (REPOS / "PortTrust/docs/screens/approve.png", None),
    "itops": (REPOS / "corp-it-ops-lab/docs/poster.png", (4, 4, 1916, 1072)),
    "qctrace": (REPOS / "qc-trace-demo/docs/screenshots/02-dashboard.png", (0, 0, 1280, 900)),
    "wms": (ROOT / "WMS/screens/01-control-tower.png", None),
}
for name, (src, box) in SHOTS.items():
    im = Image.open(src).convert("RGB")
    if box:
        im = im.crop(box)
    if im.width > 1800:
        im = im.resize((1800, round(im.height * 1800 / im.width)), Image.LANCZOS)
    im.save(OUT / f"{name}.webp", quality=86, method=6)
    print(name, im.size, (OUT / f"{name}.webp").stat().st_size // 1024, "KB")

# 스마트배차 기사 앱 화면은 모서리를 둥글게 따로 잘라 겹쳐 씁니다.
im = Image.open(ROOT / "docs/smart-dispatch/assets/crop_act1_ui.png").convert("RGB").crop((1520, 46, 1900, 804))
mask = Image.new("L", (im.width * 4, im.height * 4), 0)
ImageDraw.Draw(mask).rounded_rectangle((0, 0, mask.width - 1, mask.height - 1), 200, fill=255)
im.putalpha(mask.resize(im.size, Image.LANCZOS))
im.save(OUT / "dispatch-phone.webp", quality=88, method=6)
