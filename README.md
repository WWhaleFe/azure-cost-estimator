# Azure 견적 시뮬레이션

Azure Retail Prices API를 호출하여 **용량제(PAYG)·절약 플랜(1Y/3Y)·예약(1Y/3Y)** 가격을 한 견적표에서 동시 비교하는 단일 페이지 웹 도구입니다. 단가는 모두 Azure 공시 가격에서 실시간 조회되며, 코드에 하드코딩된 수치는 없습니다.

---

## 빠른 시작

### 방법 1. 배포된 페이지에서 바로 사용 (가장 쉬움)

브라우저에서 다음 주소에 접속하세요.

```
https://azure-cost-estimator.vercel.app
```

페이지가 열리면 화면 상단 배너에 다음 메시지가 표시되어야 정상입니다.

```
✓ 연결 정상 (프록시: vercel-fn)
```

만약 빨간 글씨로 실패 메시지가 보이면 그 글씨를 클릭하세요. 정중앙 모달이 열리며 환경별 해결 방법이 안내됩니다.

### 방법 2. 로컬에서 실행

v103부터 **Vite** 기반으로 빌드/실행합니다. **Node.js**가 필요합니다 (HTML 더블클릭 `file://` 방식은 여전히 불가).

#### 사전 준비

- Node.js 18+ — [nodejs.org](https://nodejs.org/)

#### 실행 명령

저장소를 클론한 뒤 디렉토리에서:

```bash
npm install       # 최초 1회 (의존성 설치)
npm run dev       # 개발 서버 (http://localhost:5173)
```

배포용 정적 산출물을 만들려면:

```bash
npm run build     # dist/ 생성
npm run preview   # 빌드 결과 미리보기
```

테스트:

```bash
npm test              # Vitest (녹화 픽스처 기반, 네트워크 불필요)
RUN_LIVE=1 npm test   # 라이브 스모크 포함 (실제 prices.azure.com 호출)
```

가격 정규화 순수 함수·구간 요금 선택(`pickTieredMeter`)·서비스 조회 매칭(VM 커스텀·Public IP·Event Hubs·Service Bus·Container Apps·Front Door·Microsoft Fabric·Azure Monitor·Key Vault·GitHub·Azure ML)·서버리스 프록시 핸들러·CSV 양식과 카탈로그의 일치·네트워크 계층(진행 중 요청 병합, 프록시 쿨다운 복귀, 계단식 타임아웃, 429 백오프)·일괄 조회의 빈칸 재조회를 검증합니다. 실제 API 응답은 `test/fixtures/*.json`에 녹화되어 결정론적으로 돌아가며, GitHub Actions(`.github/workflows/ci.yml`)가 push/PR마다 build + test를 실행합니다.

#### 접속

개발 서버 실행 후 브라우저 주소창에:

```
http://localhost:5173/
```

---

## 사용 방법

### 1. 통화 선택

상단 우측 드롭다운에서 KRW / USD / EUR / JPY 중 선택합니다. 통화를 바꾸면 다음 가격 조회부터 해당 통화로 응답이 옵니다.

### 2. 행 추가

표 아래 "+ 행 추가" 버튼을 누르면 빈 행이 생깁니다.

### 3. 서비스 입력

각 행에서 다음 순서로 입력합니다.

1. **Region** — 리전 선택 (Korea Central, Japan East 등)
2. **분류** — 자유 입력 (예: "Web Server(운영망)")
3. **Service Category** — Virtual Machine / Storage / VPN Gateway 등
4. **Service name (SKU)** — 시리즈/인스턴스 선택
5. **상세 사양** — 자동 채워짐. VM 은 어느 시리즈든 같은 순서로 적습니다 — `운영체제, CPU:Ncore RAM:XGB, GPU:…, Temp:…GB` (GPU·임시 스토리지는 카탈로그에 있는 시리즈만)
6. **Qty / 사용량(Hours)** — 한 달 = 730 Hours

### 4. 옵션 설정

행을 클릭하면 우측 옵션 패널이 펼쳐집니다. 운영체제, 라이선스 옵션(라이선스 포함 / Azure Hybrid Benefit), 디스크 종류, VPN Gateway SKU 등을 설정한 뒤 **확인** 버튼을 누르면 가격이 조회됩니다. 패널 외부를 클릭해도 자동 적용됩니다.

### 5. 열 정렬 — 오름차순 / 내림차순 / 원본 순서 (v124)

각 열 헤더를 누르면 **오름차순 → 내림차순 → 원본 순서**로 순환합니다(헤더에 ▲▼ 표시). Region·분류·Service Category·SKU·상세 사양·Qty·사용량은 물론, 5개 가격 그룹의 **Unit Price / 1 Monthly Cost / 1 Year Cost 15개 열**도 계산된 값 기준으로 정렬됩니다.

- 정렬 중인 열은 헤더 아래쪽 **노란 강조선**과 **▲▼** 로만 표시합니다(헤더 배경을 덮지 않아 글자가 그대로 읽힙니다).
- 화면 상단에 **`현재 'Qty' 열 오름차순으로 보는 중`** 이 정렬을 푸는 순간까지 **계속** 떠 있습니다.
- 정렬은 **보기 순서만** 바꿉니다. 원본 입력 순서는 그대로 보관되므로 상단 **"↺ 원본 데이터 순으로 보기"** 버튼이나 같은 헤더 3번째 클릭으로 언제든 정확히 되돌아갑니다.
- 가격이 없는 행은 오름·내림 어느 쪽이든 **항상 아래로** 모입니다(빈 칸이 위에 몰려 읽기 어려워지는 것을 막습니다).
- 값이 같으면 원본 순서를 유지합니다(안정 정렬).
- 정렬 중에는 **드래그 순서 변경이 잠깁니다**(보이는 순서와 원본 순서가 달라 결과가 어긋나기 때문). 원본 순서로 되돌린 뒤 옮기세요.
- 엑셀·CSV 내보내기는 **화면에 보이는 순서를 따릅니다**(정렬한 대로 저장됩니다).

### 6. 열 너비 조절 (v130)

열 헤더의 **오른쪽 경계**를 잡고 끌면 그 열의 너비가 바뀝니다. **다른 열의 너비는 그대로 있고**, 표 전체 폭만 끈 만큼 늘거나 줄어듭니다(가로 스크롤로 따라갑니다). 경계를 **더블클릭**하면 그 열만 기본 너비로 돌아갑니다.

- 조절한 너비는 브라우저에 저장돼 다음 방문에도 유지됩니다.
- 열 경계 드래그는 **정렬로 취급하지 않습니다**(헤더 가운데를 눌러야 정렬).
- '열 보기' 체크박스로 숨긴 열은 폭 계산에서 빠지고, 다시 표시하면 조절해 둔 너비 그대로 돌아옵니다.

### 7. 엑셀 내보내기 (CSV 동시 저장)

상단 우측 "엑셀 내보내기" 버튼을 누르면 견적표 전체가 xlsx로 저장되며, **같은 이름의 CSV 파일도 함께** 만들어집니다. 이 CSV는 "CSV 불러오기" 양식과 동일한 형식이라 나중에 그대로 다시 불러와 견적을 복원할 수 있습니다.

월·연 비용과 합계 칸은 수식(단가×Qty×Hours, 연=월×12)이라 엑셀에서 값을 고치면 다시 계산됩니다. 월 정액 항목은 단가 칸에 월 단가(/월 표시)를 넣고 월 비용=단가×Qty로 계산하며 Hours는 무시합니다.

폴더 선택을 지원하는 브라우저(Chrome/Edge)에서는 저장할 폴더를 고르는 창이 떠서 지정한 위치에 두 파일이 저장됩니다. 그 외 브라우저에서는 두 파일이 자동으로 다운로드 폴더에 받아집니다.

### 8. MS 형식으로 내보내기 (v129)

상단 우측 **"MS 형식으로 내보내기"** 버튼은 견적을 **MS 가격 계산기(azure.microsoft.com/pricing/calculator)의 Export 산출물과 같은 파일**로 저장합니다. 파일명도 MS 와 같은 `ExportedEstimate.xlsx` 입니다. 기존 "엑셀 내보내기"(자체 서식·5개 가격 그룹 비교)는 그대로 있고, 이 버튼이 하나 더 붙는 형태입니다.

MS 산출물을 그대로 따릅니다 — 시트명 `Your Estimate`, 열 구성 `Service category / Service type / Custom name / Region / Description / Estimated monthly cost / Estimated upfront cost`, Segoe UI Light 글꼴, 헤더 채우기, 통화 서식(`[$$]#,##0.00`), `Support · Licensing Program · Billing Account · Billing Profile · Total` 요약 블록, 회색 면책 문구와 생성 시각까지.

- **결제 옵션 선택** — 버튼 왼쪽 드롭다운에서 `Pay as you go / 1·3 year savings plan / 1·3 year reserved` 중 하나를 고릅니다. 고른 값은 금액뿐 아니라 MS 와 같은 방식으로 Description 문구에도 표기됩니다(`… x 730 Hours (3 year reserved), …`).
- **분류 매핑** — 앱의 ServiceCategory 를 MS 체계로 옮깁니다(`Virtual Machine` → `Compute / Virtual Machines`, `Azure Kubernetes Service` → `Containers / Azure Kubernetes Service (AKS)` …).
- **Custom name** — 표의 **분류** 칸(예: `Web/WAS Server`)이 그대로 들어갑니다.
- **Region** — `Korea Central (한국 중부)` 같은 화면 라벨에서 한국어 주석을 떼고 MS 영문 표기(`Korea Central`)로 적습니다.
- 선택한 결제 옵션의 가격이 아직 없는 행은 **0 원으로 나가며**, 몇 행이 그랬는지 알림이 뜹니다. 조회를 마친 뒤 다시 내보내세요.

Total 칸은 SUM 수식이라 항목 금액을 고치면 합계가 다시 계산됩니다(MS 원본 파일은 숫자만 들어 있습니다).

#### MS 산출물과 자동으로 같아지지 않는 부분

| 항목 | 상태 |
|---|---|
| 파일 서식·열 구성·요약 블록·면책 문구 | **완전 일치** — `samples/ExportedEstimate.xlsx` 와 xlsx 파트를 글자 단위로 대조하는 테스트가 지킵니다 |
| Description 문장 | VM 첫 절만 원본으로 확인됨(`MS_DESCRIPTION_VERIFIED`). 나머지 서비스는 같은 규칙으로 조립한 근사치입니다 |
| 행 묶음 방식 | MS 는 VM 한 항목에 관리 디스크·데이터 전송을 딸려 넣습니다(`… OS Only; 0 managed disks – S4; Inter Region transfer type, 5 GB …`). 이 도구는 각각 별도 행이라 **같은 시나리오라도 행 수가 다릅니다** |
| 금액 | 둘 다 Retail Prices API 가 출처라 원칙적으로 같지만, 미터 선택이 다르면 어긋납니다(서비스별 수준은 `docs/service-status.csv`) |
| Estimated upfront cost | 이 도구는 예약·절약 단가를 시간당으로 환산해 월 비용에 녹이므로 **항상 0** 입니다 |

Description 문장을 서비스별로 확정하려면 MS 계산기에서 해당 서비스 견적을 내보내 `samples/` 에 넣고 대조 테스트를 추가하면 됩니다 — VM 에 한 것과 같은 방식입니다.

### 9. CSV 양식으로 일괄 입력

행이 많을 때 일일이 입력하는 대신, 정해진 양식의 CSV를 업로드하여 견적 행을 한 번에 만들 수 있습니다. (지원 서비스: 드롭다운에 있는 전 서비스)

1. 상단 우측 **"CSV 양식 다운로드"** 버튼(엑셀 내보내기 왼쪽)을 눌러 빈 양식을 받습니다. 양식 컬럼은 `Region, 분류, ServiceCategory, SKU, Qty, Hours, Options` 이며, 파일 하단 `#` 줄에 서비스별 허용 옵션 값이 안내되어 있습니다.
2. 양식을 채웁니다. `Options` 칸은 `키=값`을 세미콜론(;)으로 구분합니다(예: `os=Windows; tier=Standard; series=D-series v5`). `SKU` 칸에는 인스턴스/디스크/게이트웨이 이름을 넣습니다(프로비저닝형 디스크는 비움).
3. **"CSV 불러오기"** 버튼으로 채운 파일을 업로드합니다. 행이 생성되고 각 행의 가격이 자동 조회됩니다. 기존 행이 있으면 교체할지 뒤에 추가할지 묻습니다.

`#` 로 시작하는 줄과 빈 줄은 무시되며, 지원하지 않는 서비스나 Region 행은 건너뛰고 완료 후 제외 건수를 알려줍니다.

#### 기존 견적에 덧붙이기 — "＋ CSV로 견적 추가하기" (v123)

표 아래 **"＋ CSV로 견적 추가하기"** 버튼("+ 행 추가" 왼쪽)은 CSV의 행을 **지금 작성 중인 견적 뒤에 그대로 덧붙입니다**. 기존 행은 지우지 않고 교체 여부도 묻지 않으므로, 견적을 나눠 만들거나 부서·환경별 CSV를 하나로 합칠 때 씁니다.

- 상단 **"CSV 불러오기"** — 기존 행이 있으면 *교체할지 뒤에 추가할지* 묻습니다(기존 동작).
- 하단 **"＋ CSV로 견적 추가하기"** — 묻지 않고 **항상 추가**합니다.

#### 원본 1개 항목이 2행이 되는 경우

기존 견적서를 이 양식으로 옮길 때, 원본 **1개 항목이 견적서 2행**이 되는 일이 있습니다. 과금 미터의 단위가 서로 달라 `단가 × Qty × Hours` 한 줄로 표현할 수 없기 때문입니다.

| 원본 항목 | 나뉘는 이유 |
| --- | --- |
| Log Analytics | 수집(GB 당) · 보존(GB/월 당) |
| Azure Monitor | 메트릭 수집(10M 샘플 당) · 경고 규칙(개/월 당) |
| Backup | 보호 인스턴스(대/월 당) · 백업 저장소(GB/월 당) |
| Azure Key Vault Premium | 작업(10K 건 당) · HSM 키(키/월 당) |
| Azure OpenAI | 입력 토큰 · 출력 토큰 단가 상이 |
| Azure DevOps | 사용자(명/월 당) · 병렬 작업(개/월 당) |

**택일이 아니라 함께 청구되는 관계**라 두 행을 더한 값이 원본 1개 항목에 대응합니다. 분류 열에 `(1/2)`, `(2/2)` 같은 표시를 직접 넣어 두면 나중에 알아보기 쉽습니다.

#### 조회 진행 팝업 (v122)

일괄 조회가 시작되면 진행 팝업이 뜹니다. 진행률과 함께 **지금 어떤 항목을 조회 중인지** 보여주고, 조회가 끝날 때까지 **배경 화면은 조작할 수 없습니다**(값이 채워지는 도중 행을 고쳐 결과가 어긋나는 것을 막습니다).

조회가 끝나면 같은 팝업에 결과가 남습니다. **전부 성공한 경우에는 2초 카운트다운 뒤 자동으로 닫히고**, 실패한 행이 있으면 목록을 읽을 수 있도록 닫지 않습니다(닫기 버튼은 언제든 누를 수 있습니다).

```
조회 완료 (일부 실패)          101 / 104
조회 성공 101행 · 조회 실패 3행
가격을 찾지 못한 행 (재조회 1회 시도)
 · Virtual Machine · D4s_v5 (웹 서버(Linux))
 · Virtual Machine · E8ds_v7 (DB 서버(메모리 v7))
```

#### 빈칸 자동 재조회 (v121)

일괄 조회 중에는 프록시 전환·API 스로틀링 같은 **일시적** 실패가 섞여 가격 칸이 빈 채로 남을 수 있습니다. 모든 조회가 끝나면 빈칸만 골라 **최대 3회 더 조회**합니다(라운드마다 간격을 늘리고, 한 라운드에서 하나도 못 건지면 중단).

확정적 실패(그 리전에 없는 SKU, 옵션 조합 불일치)는 이미 캐시가 받아주므로 재조회에 추가 네트워크 비용이 들지 않습니다. 끝내 실패한 행은 위 팝업에 목록으로 표시됩니다.

통화를 바꿔 전 행을 다시 조회할 때도 같은 팝업·재조회가 적용됩니다.

#### 플랫폼·거버넌스 서비스 5종 (v127 추가)

기존 견적에서 "템플릿에 대응 ServiceCategory 가 없어" 옮기지 못하던 항목들을 드롭다운·CSV 양식에 넣었습니다.

| ServiceCategory | 주요 옵션 | Qty / Hours 넣는 법 |
| --- | --- | --- |
| **Microsoft Fabric** | `metric=용량 (CU 시간)` + `capacity=F2…F2048` / `metric=OneLake 저장소 (GB/월)` + `storageItem=…` | 용량은 Hours=월 사용시간(24×7 → 730). **F SKU 의 CU 수는 자동으로 곱합니다**(F64 → CU 단가 ×64). 저장소는 Hours=GB |
| **Azure Monitor** | `group=메트릭 / 경고 (월) / 로그 / 약정 계층 (일) / 웹 테스트` + `item=…` | 메트릭=샘플 수÷단위(10M·1K), 경고=Hours 1·Qty 규칙 수, 로그=GB, 약정 계층=일수(예 30) |
| **Azure Key Vault** | `tier=Standard / Premium / Managed HSM` + `metric=…` | 작업(10K)=만 건 수, 키·갱신=Hours 1·Qty 개수, Managed HSM=Hours 730 |
| **GitHub** | `plan=GitHub Enterprise 사용자 (월) / Copilot … / Advanced Security … / Actions … / Codespaces …` | 사용자·커미터=Hours 1·Qty 인원 수, Actions=분, 저장소·전송=GB |
| **Azure Machine Learning** | `metric=vCPU·GPU 추가 요금 (시간)` 등 | Qty=vCPU·GPU 수, Hours=월 사용시간 |

- **Fabric 용량**은 Retail Prices API 에 "F64 한 줄" 미터가 없습니다. 공시 단가가 **CU 시간**뿐이고 워크로드별 미터로 쪼개져 나오므로, 계산기가 그 미터들의 **기준 CU 단가**에 F SKU 의 CU 수를 곱합니다(초과분 `Capacity Overage`·서버리스 미터는 기준에서 제외). 예약(1년/3년)도 함께 채워집니다.
- **Azure ML 워크스페이스는 무료**입니다. 관리형 컴퓨팅(Compute Instance/Cluster)은 같은 VM SKU 요금이므로 **`Virtual Machine` 행으로 따로** 적고, 이 카테고리에는 그 위에 붙는 추가 요금(Surcharge)만 넣으세요. 리전·SKU 에 따라 0원인 경우가 많으며 **0원 조회는 오류가 아닙니다**. 원본 문서에 "Workspace" 항목이 따로 있다면 `metric=워크스페이스 (무료 · 과금 미터 없음)` 행으로 0원임을 남길 수 있습니다(v128 — 아래 참고).
- **Azure DevOps · GitHub 는 리전 비종속(Global)** 이라 Region 열이 가격에 영향을 주지 않습니다.
- **Azure Monitor 와 `Log Analytics` 는 다른 카테고리**입니다. 작업 영역의 분석 로그 수집·보존·분석은 `Log Analytics`, 그 위에 붙는 기본/보조 로그·플랫폼 로그·보관·복원·검색·약정 계층은 `Azure Monitor` 입니다.
- **Elastic Cloud(Elasticsearch)는 지원하지 않습니다.** Azure Marketplace SaaS 라 Retail Prices API 에 단가가 없습니다. 직접 VM 위에 올린다면 `Virtual Machine` + `Disk` 행으로, 관리형이라면 Elastic 쪽 견적을 그대로 옮겨 적으세요. 양식에 "Elasticsearch 노드 3대"(VM `E8s_v5` ×3) + "Elasticsearch 데이터 디스크"(Disk `P20`) 예시 행이 있습니다.

#### Azure Virtual Desktop (v134 추가)

AVD 요금은 **세션 호스트 인프라**와 **사용자 접속 권한** 두 덩어리입니다. 양식에 `AVD …` 예시 7행이 한 세트로 들어 있습니다.

| 비용 | 적는 카테고리 | 작성법 |
| --- | --- | --- |
| 세션 호스트(Windows 10/11 단일·멀티 세션) | `Virtual Machine` | `os=Windows 10/11 (AVD)` — MS 공시대로 **Linux 요율**로 조회합니다. `os=Windows` 로 적으면 Windows 라이선스 요율이 붙어 과다 견적이 됩니다 |
| 세션 호스트(Windows Server) | `Virtual Machine` | `os=Windows` (라이선스 포함 또는 AHB) |
| OS 디스크 · FSLogix 프로필 · 송신 · Insights 로그 | `Disk` · `Azure Files Provisioned v2` · `Bandwidth` · `Log Analytics` | 일반 리소스와 같음 |
| 외부 고객 사용자 접속 | `Azure Virtual Desktop` | `metric=사용자 접속 - 데스크톱+앱 / 앱 전용 / 앱→데스크톱 업그레이드 (사용자/월)`, Qty=월 접속 사용자 수, Hours=1 |
| Azure Local(구 Azure Stack HCI) 세션 호스트 | `Azure Virtual Desktop` | `metric=Azure Local 서비스 요금 (vCPU/시간)`, Qty=vCPU 수, Hours=730 |

- **내부 사용자**는 M365 E3/E5/F3 · Windows E3/E5 등 라이선스에 접속 권한이 포함되어 있어 `Azure Virtual Desktop` 행이 필요 없습니다. 사용자당 요금은 외부 상업용으로만 쓸 수 있습니다.
- 세션 호스트 대수: MS 크기 조정 가이드 기준 멀티세션 vCPU 당 최대 사용자 Light 6 / Medium 4 / Heavy 2 / Power 1명, VM 은 8 vCPU 이상(예 `D8s_v5`) 권장.

#### Azure Database for PostgreSQL (v133 추가)

Flexible Server 기준입니다. **한 행에 청구 항목 하나**를 적습니다. 서버 한 대를 견적하려면 보통 컴퓨팅 행과 저장소 행, 이렇게 2행이 됩니다.

| 청구 항목 (`metric`) | 함께 쓰는 옵션 | Qty / Hours 넣는 법 |
| --- | --- | --- |
| `컴퓨팅 (시간)` | `tier=Burstable` + `instance=B1MS…B20ms` / `tier=General Purpose·Memory Optimized` + `series=Ddsv5…` + `vCores=2…96` + `ha` | Qty=서버 수, Hours=월 사용시간(730) |
| `저장소 - Premium SSD (GB/월)` 등 저장소·IOPS 5종 | `ha` | Hours=GB(GiB) 또는 프로비저닝 IOPS·MBps |
| `백업 저장소 (GB/월, 무료분 초과)` | 없음 | Hours=**무료분을 넘는 GB**. 프로비저닝 저장소 크기까지는 무료라, 그 안이면 행이 필요 없습니다 |

- **고가용성(`ha=영역 중복 HA / 동일 영역 HA`)** 을 고르면 대기 서버 몫까지 더해 컴퓨팅·저장소 단가가 **2배**가 됩니다(백업 제외). Burstable 은 HA 를 지원하지 않습니다.
- 같은 서버 안의 **논리 DB 여러 개는 추가 요금이 없습니다.** 행을 따로 만들지 마세요.
- 예약(1·3년)은 세대별 제품에 있습니다. Dadsv6·Eadsv6 같은 신세대는 예약 상품이 없어 **예약 칸이 비는 게 정상**입니다.

#### Azure OpenAI 배포 유형 (v128)

같은 모델·같은 토큰 종류라도 **배포 유형에 따라 미터와 단가가 다릅니다.** 지정하지 않으면 최대 2배까지 어긋나므로 `deploymentType` 을 반드시 함께 적으세요.

| 배포 유형 | 성격 | 상대 단가 |
| --- | --- | --- |
| `Global` | 전 세계 용량 풀 | 가장 쌈 |
| `Data Zone` | 지역(EU/US 등) 데이터 존 안에서 처리 | Global 보다 약간 비쌈 |
| `Regional` | 특정 리전 안에서만 처리 | 가장 비쌈 (Global 대비 약 1.2배) |
| `Batch Global` / `Batch Data Zone` / `Batch Regional` | 비동기 일괄 처리(24시간 내 완료) | 같은 유형의 절반 |

**리전마다 제공되는 배포 유형이 다릅니다.** 예를 들어 `koreacentral` 에서 `GPT-4.1 mini` 는 Global 만, `text-embedding-3-small` 은 Data Zone 만 있습니다. 없는 조합을 고르면 매칭 실패로 알리면서 **그 리전에서 고를 수 있는 배포 유형을 함께 표시**합니다.

```
Azure OpenAI / GPT-4.1 mini / Regional / 입력 토큰: 매칭 실패 (399건 조회).
이 리전에서 고를 수 있는 배포 유형 → Global, Batch Global
```

범위 외: **우선 처리(Priority Processing)** — 표준의 정확히 2배 단가인 별도 미터라 계산에서 제외합니다. 미세 조정·호스팅, 오디오/이미지/실시간 모델, Provisioned Throughput(PTU) 도 지원하지 않습니다.

#### 무료 허용량 차감 — Azure DevOps (v128)

Retail Prices API 는 **조직 무료 한도를 단가에 반영하지 않습니다**(Basic 사용자 단일 단가). 그대로 곱하면 실제 청구액보다 많이 나오므로, `Azure DevOps` 는 무료 수량을 빼고 계산합니다.

**과금 수량 = max(0, Qty × Hours − 무료 수량)**

| 요금제 | 무료 수량 |
| --- | --- |
| Basic Plan 사용자 (월) | 첫 5명 |
| MS-hosted / Self-hosted 병렬 작업 (월) | 첫 1개 |
| Artifacts 저장소 (GB/월) | 첫 2GB |

예) Basic 사용자 10명 → API 단가 그대로면 86,841원이지만 실제는 **43,420.5원**(5명분)입니다. 무료 한도는 **조직 단위**라 같은 조직의 다른 프로젝트가 이미 쓰고 있다면 옵션에서 `freeTier=미차감 (전량 과금)` 을 고르세요. 화면의 Unit Price 는 API 값 그대로 두고 **1 Monthly Cost 에서만 차감**되므로, 단가와 월비용이 곱셈으로 딱 맞지 않아 보일 수 있습니다.

#### 옵션 사전 읽는 법 — `↳` 줄이 중요합니다

양식 하단 사전은 서비스마다 이렇게 실립니다.

```
# Event Hubs | SKU=비움 | Options: tier=[Basic|Standard|Premium|Dedicated]; item=[Basic Throughput Unit|…|Dedicated Extended Retention]
#   ↳ tier=Standard → item=[Standard Throughput Unit|Standard Ingress Events|Standard Capture|Standard Kafka Endpoint]
```

- 서비스 줄의 `Options` 는 그 서비스에서 쓸 수 있는 값 **전체(합집합)** 입니다.
- `↳` 줄은 **부모 옵션에 따라 달라지는 하위 값**입니다. 부모와 짝이 맞지 않는 값을 적으면 업로드 시 **경고 없이 그 부모의 첫 번째 값으로 대체**되어 견적이 조용히 틀어집니다(예: `tier=Premium; item=Standard Throughput Unit` → `item` 이 `Premium Processing Unit` 으로 바뀜). 반드시 짝을 맞추세요.
- `미사용` 은 그 조합에서 무시되는 옵션 키입니다(적어도 계산에 영향 없음).

일부 미터는 첫 구간이 **무료 허용량**(0원)입니다(예: Service Bus `Standard Messaging Operations` 첫 13M, `Hybrid Connections Data Transfer` 첫 5GB, Front Door `Standard Included Routing Rules` 5개 포함). 계산기는 이런 미터에서 0원 구간을 건너뛰고 **0원이 아닌 최저 구간 단가**를 쓰며, 상태 표시줄에 `(13 초과분 단가 · 그 이하는 무료)` 로 근거를 알려줍니다. 무료 허용량 이하만 쓸 계획이라면 그 행은 견적에서 빼세요.

저장소 루트의 `azure-quote-template_file.csv` 는 앱의 "CSV 양식 다운로드" 결과와 같은 파일이며, `test/csv-template.test.js` 가 카탈로그와의 일치를 검사합니다. 서비스·SKU를 추가한 뒤에는 다음으로 재생성합니다.

```bash
UPDATE_TEMPLATE=1 npx vitest run test/csv-template.test.js
```

---

## 가격 표시 규칙

| 그룹 | 의미 |
|---|---|
| 용량제 (PAYG) | 시간당 종량제. 약정 없음 |
| 절약 플랜 1년/3년 | 시간당 환산 단가. 사용량 기반 약정 할인 |
| 예약 1년/3년 | 시간당 환산 단가. 인스턴스 단위 약정 할인 |

- **1 Monthly Cost** = Unit Price × Qty × 사용량
- **1 Year cost** = 1 Monthly Cost × 12

Storage 항목은 월 정액 청구이므로 사용량(Hours) 변경에 영향받지 않습니다.

**무료 허용량이 있는 항목**(현재 `Azure DevOps`)은 `Unit Price × max(0, Qty × 사용량 − 무료 수량)` 으로 계산합니다. 단가는 API 값 그대로 보여주고 월비용에서만 빼므로, 단가와 월비용이 곱셈으로 딱 맞지 않아 보일 수 있습니다.

**정의상 0원인 항목**(현재 `Azure Machine Learning` 의 `워크스페이스`)은 API 를 조회하지 않고 0원으로 채웁니다. 원본 견적서의 항목 수와 행 수를 맞추기 위한 자리이며, 실제 비용은 딸린 리소스(컴퓨팅·저장소·레지스트리·로그·Key Vault) 행으로 각각 잡습니다.

---

## 자주 묻는 질문

### Q. 페이지를 열었더니 "✗ file:// 감지" 메시지가 떠요

HTML 파일을 더블클릭으로 열면 발생합니다. 위의 "방법 2. 로컬에서 실행"을 따라 로컬 웹서버로 띄우거나, GitHub Pages 등 호스팅된 주소로 접속하세요.

### Q. 회사 컴퓨터에서 "✗ 외부 네트워크 차단" 메시지가 뜰니다

회사 보안 정책 / 방화벽이 외부 도메인 접근을 차단하는 환경입니다. 화면 정중앙 모달에 표시되는 도메인 목록을 IT/보안팀에 전달하여 화이트리스트 추가를 요청하세요. 추가가 어려운 경우, 개인 환경에서 실행 후 엑셀로 내보내 사내 공유하는 방법을 권장합니다.

### Q. "✗ 브라우저 차단" 메시지가 뜰니다

광고 차단 확장(uBlock, AdGuard 등) 또는 보안 확장이 fetch를 가로막을 때 발생합니다. 다음을 시도해 보세요.

1. 시크릿 / InPrivate 창에서 다시 열기
2. 광고 차단 확장 일시 중지
3. 다른 브라우저로 시도 (Chrome ↔ Edge ↔ Firefox)

### Q. 가격이 실제 청구액과 다릅니다

이 도구는 Azure Retail Prices API의 **공시 가격**을 표시합니다. EA 계약, CSP, 스타트업 크레디트 등 별도 할인은 반영되지 않습니다.

### Q. 특정 SKU의 가격이 "-" 로 표시됩니다

해당 SKU에 대한 약정 가격(예약/절약 플랜)이 존재하지 않거나, 매칭 로직이 실패한 경우입니다. F12 키를 눌러 개발자 도구의 콘솔 탭을 열면 어떤 미터가 매칭에 실패했는지 자세한 로그를 볼 수 있습니다.

---

## 파일 구조

```
.
├── index.html                     메인 페이지 (Vite 엔트리: <script type=module src=/src/main.js>)
├── package.json  vite.config.js  tsconfig.json
├── css/
│   └── main.css                   전체 스타일 (Vite가 번들)
└── src/
    ├── main.js                    엔트리: 모든 모듈을 순서대로 import
    ├── core/
    │   ├── config.js              상수, CORS 프록시 목록, 리전 (순수 export)
    │   ├── network.js             fetch 폴백, API 호출, 캐시 (apiCache/activeProxyIndex 소유)
    │   ├── registry.js            REG(서비스 레지스트리) + SERVICE_CATEGORIES
    │   ├── kernel.js              서비스가 import 하는 단일 파사드(REG·apiFetch·헬퍼·UI훅)
    │   ├── ui-hooks.js            resolver/서비스 → UI 역호출 간접층(순환 의존 차단)
    │   ├── resolver-helpers.js    가격 정규화 순수 함수(테스트 대상)
    │   └── resolver-engine.js     가격 조회 엔진(REG[fnName] 디스패치)
    ├── services/                  서비스별 정의 + 가격 매칭 (REG 에 등록)
    │   └── all.js                 전 서비스 등록 배럴(앱·테스트 공용 목록)
    ├── ui/
    │   ├── service-order.js       서비스 카테고리 표시 순서(드롭다운·CSV 양식 공유)
    │   ├── csv-template.js        CSV 양식 본문 생성(예시 행 + 옵션 사전, DOM 비의존)
    │   ├── bulk-resolve.js        일괄 조회 동시 실행 풀 + 빈칸 자동 재조회(DOM 비의존)
    │   ├── progress-modal.js      조회 진행 팝업(<dialog> 모달 — 조회 중 배경 조작 차단)
    │   ├── export-csv.js          엑셀 내보내기 + CSV 양식 다운로드/업로드/직렬화
    │   ├── ms-estimate.js        MS 가격 계산기 내보내기 형식 생성(OOXML·ZIP, DOM 비의존)
    │   └── export-ms.js          "MS 형식으로 내보내기" 버튼 연결
    ├── diagnostics.js             연결 진단, 환경별 안내 모달
    └── ui-and-bootstrap.js        행/표/옵션 패널/부트스트랩 + UI훅 등록
```

로드 순서는 `src/main.js`의 import 그래프가 결정합니다: 서비스(REG 등록) → resolver-engine → diagnostics → ui-and-bootstrap → remark. 각 파일은 ES 모듈이며 전역 스코프 대신 명시적 import/export 로 연결됩니다. 서비스는 문자열 디스패치(`window['_resolve_*']`) 대신 공유 레지스트리 `REG` 에 등록됩니다. 빌드/번들은 Vite가 담당합니다.

---

## 기술 정보

- **API**: `https://prices.azure.com/api/retail/prices?api-version=2023-01-01-preview`
- **CORS**: **Vercel 서버리스 프록시(`/api/prices`, 같은 오리진)** 를 1순위로 시도. Vercel 배포에선 CORS 자체가 없음. 서버리스 함수가 없는 환경(임의의 정적 호스트·로컬 Vite dev)에선 자동으로 direct → corsproxy.io → allorigins-raw → allorigins-get → codetabs.com → cors.x2u.in 공개 프록시 체인으로 폴백
- **외부 라이브러리**: SheetJS (xlsx), xlsx-js-style (모두 CDN 로드 — 번들 제외, 런타임 전역)
- **빌드**: Vite (ES 모듈 번들) · **프레임워크 의존성 없음** (Vanilla JavaScript)
- **테스트/타입**: Vitest, TypeScript(allowJs, 점진 도입) — devDependencies

---

## Vercel 배포 (권장 — CORS 프록시 불필요)

앱을 Vercel로 배포하면 같은 오리진의 서버리스 함수(`api/prices.js`)가 Azure API를 대신 호출하므로 공개 CORS 프록시에 의존하지 않습니다.

1. [vercel.com](https://vercel.com)에서 이 저장소를 Import
2. Framework Preset은 **Vite**로 자동 인식됨 (`vercel.json`에 명시)
   - Build Command: `npm run build` · Output: `dist` · Functions: `api/prices.js`
3. **Deploy** — 배포 후 상단 배너에 `✓ 연결 정상 (프록시: vercel-fn)` 표시되면 서버리스 프록시로 동작 중

CLI로 배포하려면: `npm i -g vercel && vercel` (최초 로그인 필요).

방문 통계: `index.html`에 Vercel Web Analytics 스크립트(`/_vercel/insights/script.js`)가 들어 있습니다. 프로젝트 대시보드의 **Analytics → Enable**을 눌러야 집계가 시작됩니다. 켜지 않은 배포나 로컬 개발 서버에서는 스크립트 요청이 404로 끝나며 앱 동작에는 영향이 없습니다.

`api/prices.js`는 대상 host를 `prices.azure.com`으로 강제해 오픈 프록시 악용을 차단합니다.


## Cloudflare Pages 배포 (무료 플랜에서 광고·후원 가능)

Vercel Hobby 는 약관상 비상업 용도만 허용합니다. 광고·후원을 붙일 배포는 Cloudflare Pages 를 씁니다. `functions/api/prices.js` 가 Vercel 의 `api/prices.js` 와 같은 일을 해서 `/api/prices` 가 같은 오리진으로 동작하고, 프런트 코드는 그대로입니다. 연결 방법·빌드 설정·무료 한도는 [docs/cloudflare-pages.md](docs/cloudflare-pages.md)를 보세요.

로컬에서 Cloudflare 런타임으로 확인하려면: `npm run build && npx wrangler@latest pages dev dist`

---

## 주의 사항

- 이 도구는 **읽기 전용**입니다. Azure 리소스를 생성하거나 변경하지 않으며, 입력한 견적 내용은 외부로 송신하지 않습니다.
- 배포 사이트는 방문 수 집계를 위해 **Vercel Web Analytics**를 씁니다. 쿠키를 쓰지 않고, 페이지 주소·국가·기기 종류 같은 익명 방문 정보만 집계합니다. 견적 표의 내용은 보내지 않습니다.
- 표시된 가격은 참고용이며, 실제 청구는 Azure Cost Management 또는 청구서를 확인하세요.
- Azure 가격 정책은 수시로 변경될 수 있습니다.
