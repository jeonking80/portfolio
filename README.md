# 제조·물류 기업 전산부터 현장 시스템까지

인프라 · 품질 · 창고 · 설비 · 해외영업 업무의 사고를 방화벽·DB·서버 구조로 막도록 설계·검증한 전우석 포트폴리오 허브입니다.
현장 업무 규칙과 검증 기준을 직접 정의하고, AI 도구로 구현한 뒤 정상 흐름과 실패 시나리오를 테스트했습니다.

- **온라인 포트폴리오:** <https://jeonking80.github.io/portfolio/>
- **AI 에이전트 개발·업무 자동화 사례:** [온라인 페이지](https://jeonking80.github.io/portfolio/ai-agent-cases/) · [`ai-agent-cases.pdf`](./docs/pdfs/ai-agent-cases.pdf)
- **포트폴리오 PDF:** [`enterprise-field-systems-portfolio.pdf`](./docs/pdfs/enterprise-field-systems-portfolio.pdf)
- **산업별 AI·시스템 데모 포트폴리오:** [`ai-system-demo-hub.pdf`](./docs/pdfs/ai-system-demo-hub.pdf)
- **스마트배차 포트폴리오:** [온라인 페이지](https://jeonking80.github.io/portfolio/smart-dispatch/) · [`smart-dispatch-portfolio.pdf`](./docs/smart-dispatch/pdfs/smart-dispatch-portfolio.pdf)

| 프로젝트 | 대상 사용자 | 무엇을 하는 시스템인가 | 핵심 초점 | 상세 내용 | 시연 · 저장소 |
| --- | --- | --- | --- | --- | --- |
| **IT Ops Lab** | 전산 담당자 | 서버·네트워크·계정 상태를 확인하고 공유폴더 접속 장애를 진단·복구 | 접근 통제 · 장애 복구 | [상세 보기](./docs/pdfs/it-ops-lab.pdf) | [시연 영상](https://drive.google.com/file/d/1wzD9gonIddTuNBe6FIL3fSaOJjJyzUu7/view?usp=drivesdk) · [GitHub](https://github.com/jeonking80/corp-it-ops-lab) |
| **QC Trace** | 품질 검사자·출하 담당자 | 검사 결과를 기록하고 합격·승인 수량만 출하 *(95 합격 시 100 출하 차단)* | 검사 · 출하 규칙 | [상세 보기](./docs/pdfs/qc-trace.pdf) | [시연 영상](https://drive.google.com/file/d/1pu8pubFH4eOlXEh4JupOygdOmBzM3Ze_/view?usp=drivesdk) · [GitHub](https://github.com/jeonking80/QC-Trace-Demo) |
| **WMS Lite** | 창고·물류 담당자 | 품목별 위치·수량을 관리하고 입고·피킹·포장·출고 흐름을 통제 | 실물 · 재고 일치 | [상세 보기](./docs/pdfs/wms-lite.pdf) | [시연 영상](https://drive.google.com/file/d/1-YvkuorrMYQOaOQkMk6DwNKEiM2UMlZ_/view?usp=drivesdk) · [GitHub](https://github.com/jeonking80/portfolio/tree/main/WMS) |
| **HMI-MES** | 생산 작업자·설비 담당자 | 설비 감시·운전 제어·알람·생산 실적 정산 *(시뮬레이터 시연)* | 설비 명령 · 실적 | [상세 보기](./docs/pdfs/hmi-mes.pdf) | [시연 영상](https://drive.google.com/file/d/1g53471ZBH0BxsWQyyBarxEuFO4-pbnA2/view?usp=drivesdk) · [GitHub](https://github.com/jeonking80/portfolio/tree/main/HMI-MES) |
| **TradeFlow AI** | 해외영업·구매 담당자 | 영문 견적요청서를 판독해 견적·발주·송장 초안 생성 *(모의 ERP 검증)* | AI · 승인 경계 | [상세 보기](./docs/pdfs/tradeflow-ai.pdf) | [시연 영상](https://drive.google.com/file/d/1mzi9GklYZ433kotFdPNf3qRVenlJAI4m/view?usp=drivesdk) · [GitHub](https://github.com/jeonking80/TradeFlow-AI) |
| **DemandLens AI** | 발주·영업 담당자 | 자체 구축 로컬 LLM으로 판매를 자연어 조회하고, 판매량 예측과 가상 재고로 발주 검토량 계산 | 로컬 LLM · SQL 안전 | [상세 보기](./docs/pdfs/demandlens-ai.pdf) | [시연 영상](https://drive.google.com/file/d/1t5JPX5Sh3PY6FEB9UJa4TPCQBAMssXqE/view?usp=drivesdk) · [GitHub](https://github.com/jeonking80/demandlens-ai) |
| **LegalAI Workspace** | 법무·계약 담당자 | 계약서 개인정보를 로컬에서 가명화·파기하고, 법령 근거 검증 Q&A·서면 초안·직무 분리 승인을 통합 | 로컬 PII · 근거 검증 | [상세 보기](./docs/pdfs/legal-ai-workspace.pdf) | [시연 영상](https://drive.google.com/file/d/1agjylNMrYPKZfYocdaDO18DO8b8SjfUk/view?usp=drivesdk) · [GitHub](https://github.com/jeonking80/legal-ai-workspace) |
| **Campus Data Platform** | 기획처·산학협력단·취업팀 | 학사·LMS·취업·산학 데이터를 매일 자동 수집·검증해 교육부 공시와 국고사업 성과를 통합 관리 | RLS 격리 · 독립 검산 | [상세 보기](./docs/pdfs/campus-data-platform.pdf) | [공개 데모](https://campus-data-platform-lac.vercel.app) · [시연 영상](https://drive.google.com/file/d/1ym655BTc4tasnIhEL9Ey5F22wg7_z7vK/view?usp=drivesdk) · [GitHub](https://github.com/jeonking80/campus-data-platform) |
| **PortTrust** | 터미널·운송사·관제 담당자 | 항만 컨테이너 인계 때 두 회사가 같은 기록을 각자 보관하고 함께 승인 *(로컬 시연용)* | 양측 승인 · 원장 비교 | [상세 보기](./docs/pdfs/porttrust.pdf) | [시연 영상](https://drive.google.com/file/d/1dYHv-i75bEKVTI4BnKXsO4-NBYT9QJCS/view?usp=drivesdk) · [GitHub](https://github.com/jeonking80/PortTrust) |

> ※ 각 프로젝트는 업무 영역별로 독립 설계·검증한 포트폴리오이며 단일 통합 상용 ERP가 아닙니다.

## 저장소 내 상세 문서

- [HMI-MES 문서 및 전체 PDF](./HMI-MES/)
- [QC-Trace 설계·규칙 문서](./QC-Trace/)
- [WMS Lite 문서 및 전체 PDF](./WMS/)
- [포트폴리오 PDF 소스 (`src/`)](./src/) · [배포 PDF (`docs/pdfs/`)](./docs/pdfs/)
- [LegalAI Workspace PDF 소스 (`src/legal-ai/`)](./src/legal-ai/) · [산업별 AI·시스템 데모 허브 PDF 소스 (`src/ai-system-demo-hub/`)](./src/ai-system-demo-hub/)
- [Campus Data Platform PDF 소스 (`src/campus-data-platform/`)](./src/campus-data-platform/)
- [PortTrust PDF 소스 (`src/porttrust/`)](./src/porttrust/)
- [WMS Lite PDF 소스 (`src/wms-lite/`)](./src/wms-lite/)
- [TradeFlow AI PDF 소스 (`src/tradeflow-ai/`)](./src/tradeflow-ai/)
- [IT Ops Lab PDF 소스 (`src/it-ops-lab/`)](./src/it-ops-lab/)
- [QC Trace PDF 소스 (`src/qc-trace/`)](./src/qc-trace/)
- [HMI-MES PDF 소스 (`src/hmi-mes/`)](./src/hmi-mes/)
