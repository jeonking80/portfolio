# Portfolio · 전우석

전산 인프라·네트워크 보안·재해복구부터 생산 설비 감시·제어, 품질 검사·출하 통제, 창고 운영, 해외영업 자동화까지 1인 설계·구축·검증한 5대 포트폴리오 허브입니다.

- **온라인 포트폴리오 허브:** <https://jeonking80.github.io/portfolio/>
- **5대 포트폴리오 종합 요약 PDF (2쪽 · 각 프로젝트 2쪽 PDF 링크 내장):** [`전우석_포트폴리오_종합요약.pdf`](./전우석_포트폴리오_종합요약.pdf) · [웹 바로 열기](https://jeonking80.github.io/portfolio/pdfs/jeon-wooseok-portfolio-overview.pdf)

| 프로젝트 | 대상 사용자 | 핵심 역할 (쉬운 설명) | 주요 기술 | 상세 2쪽 PDF | 시연 · 저장소 |
| --- | --- | --- | --- | --- | --- |
| **IT Ops Lab** | 전산 담당자 | 서버·네트워크·계정 상태를 보고, 공유폴더 접속 장애를 찾아 복구 | Hyper-V 8VM · OPNsense · AD · SQL Server 2022 · FastAPI | [2쪽 PDF](https://jeonking80.github.io/portfolio/pdfs/it-ops-lab-2p.pdf) | [시연 영상](https://jeonking80.github.io/corp-it-ops-lab/) · [GitHub](https://github.com/jeonking80/corp-it-ops-lab) |
| **HMI-MES** | 생산 작업자·설비 담당자 | 설비 상태를 보고, 작업을 제어하고, 알람·생산 실적을 확인 *(시뮬레이터 시연)* | Python · FastAPI · OPC UA(`asyncua`) · React 19 · PostgreSQL 17 | [2쪽 PDF](https://jeonking80.github.io/portfolio/pdfs/hmi-mes-2p.pdf) | [시연 영상](https://hmi-mes.vercel.app/portfolio/demo.html) · [공개 데모](https://hmi-mes.vercel.app/) · [GitHub](https://github.com/jeonking80/HMI-MES) |
| **QC Trace** | 품질 검사자·출하 담당자 | 검사 결과를 기록하고, 합격·승인 수량만 출하 *(예: 95 합격 시 100 출하 차단)* | .NET 8 · ASP.NET Core · SQL Server 2022 SP · Docker | [2쪽 PDF](https://jeonking80.github.io/portfolio/pdfs/qc-trace-2p.pdf) | [시연 영상](https://jeonking80.github.io/QC-Trace-Demo/) · [GitHub](https://github.com/jeonking80/QC-Trace-Demo) |
| **WMS Lite** | 창고·물류 담당자 | 물건이 어디에 몇 개 있는지 관리하고, 입고·피킹·포장·출고를 처리 | Next.js 16 · PostgreSQL 17(`FORCE RLS`) · Better Auth · Claude API | [2쪽 PDF](https://jeonking80.github.io/portfolio/pdfs/wms-lite-2p.pdf) | [시연 영상](https://wms-saa-s-platform.vercel.app/portfolio/demo.html) · [공개 데모](https://wms-saa-s-platform.vercel.app/dashboard/v2) · [GitHub](https://github.com/jeonking80/WMS-SaaS-Platform) |
| **TradeFlow AI** | 해외영업·구매 담당자 | 견적 요청서를 읽고 견적·발주·송장 초안을 만듦 *(ERP 연동은 모의 검증)* | Next.js · FastAPI · PostgreSQL(`pgvector`) · Gemini API · Mock ERP | [2쪽 PDF](https://jeonking80.github.io/portfolio/pdfs/tradeflow-ai-2p.pdf) | [시연 영상](https://drive.google.com/file/d/1AE4ENLVjhU9wE1WrPfcELbJ_vzBJ5BKd/view?usp=drivesdk) · [GitHub](https://github.com/jeonking80/TradeFlow-AI) |

> ※ 5개 프로젝트는 각 직무 시나리오 해결을 위해 가상화 랩·시뮬레이터·가상 데이터·모의 ERP 기반으로 독립 설계·구축·검증한 포트폴리오입니다.

## 저장소 내 상세 문서

- [HMI-MES 문서 및 전체 PDF](./HMI-MES/)
- [QC-Trace 설계·규칙 문서](./QC-Trace/)
- [WMS Lite 문서 및 전체 PDF](./WMS/)
- [2쪽 PDF 및 종합 요약 PDF 소스 (`src/`)](./src/) · [웹 배포 PDF (`docs/pdfs/`)](./docs/pdfs/)
