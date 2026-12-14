# CLAUDE.md

사내 B2B 업무 시스템(구매업무 등 고밀도 데이터 화면) React 표준 프레임워크.
상세 근거·버전 호환성: `ref/react-framework-libs.html`

## 명령어 (패키지 매니저: pnpm 12, npm/yarn 사용 금지)
- `pnpm dev` 개발 서버 · `pnpm build` 타입체크+빌드 · `pnpm lint` ESLint
- 의존성 추가는 `pnpm add -E <pkg>@<ver>` (정확한 버전 고정), `pnpm-lock.yaml`을 커밋. 설치 스크립트 허용/차단은 `pnpm-workspace.yaml`의 `allowBuilds`
- `pnpm api:fetch` 백엔드 OpenAPI 명세 → `openapi/api-docs.json` (백엔드 실행 필요) · `pnpm api:gen` 명세 → `src/shared/api/generated/` 코드 생성 (orval)

## 기술 스택
| 영역 | 라이브러리 |
|---|---|
| 빌드/언어 | Vite 8, TypeScript **6.0.x 고정**(typescript-eslint가 <6.1 만 지원), React 19 |
| UI | Ant Design 6 (compact 테마, ko_KR) + @ant-design/icons |
| 그리드 | RealGrid2 + realgrid-react (상용, 라이선스 키 `VITE_REALGRID_LICENSE`) |
| 라우팅 | React Router 8 (`react-router`에서 import) |
| 상태 | TanStack Query 5 (서버 상태), Zustand 5 (전역 클라이언트 상태) |
| 통신 | Axios + 공통 인터셉터, orval(OpenAPI → 타입·호출 함수 생성) |
| 폼/검증 | React Hook Form 7 + Zod 4 (+ @hookform/resolvers) |
| 기타 | Day.js, i18next/react-i18next |
| 품질 | ESLint + Prettier, Vitest + Testing Library, Playwright, MSW |

## 폴더 구조
```
src/
  app/        전역 Provider, 라우터, 화면 등록부(screens.tsx)
    layout/   화면 틀: 헤더, GNB, MDI 탭, LNB(전체메뉴·메뉴맵·즐겨찾기)
    menu/     메뉴·즐겨찾기 API, 탭 스토어, URL↔탭 동기화(useMdi)
    page/     업무 화면 공통 제목 줄(PageHeader), 준비중 화면
  features/   업무 모듈별 화면·스키마·API (예: features/auth, features/purchase/request)
  shared/     공통 컴포넌트(form, grid, page, popup, file)와 공통 CSS, api 클라이언트(client, request, codes), 유틸
    api/generated/  orval 자동 생성 (endpoints.ts 호출 함수, model/ 타입). 직접 수정 금지
  mocks/      MSW 핸들러(handlers/<모듈>.ts), 샘플데이터(data/<이름>.ts)
openapi/      백엔드 OpenAPI 명세 스냅샷(api-docs.json, 커밋) · scripts/ 명세 받기 스크립트 · orval.config.ts 생성 설정
```

### features 폴더·파일명 규칙
- 폴더는 메뉴 단위: `features/<대메뉴>/<중메뉴>/` (예: `features/purchase/request/`). 폴더명은 영문 소문자(여러 단어면 kebab-case)
- 컴포넌트(`.tsx`): **도메인+역할 PascalCase, 파일명 = default/named export 컴포넌트명** (앱 전체 고유)
  - 화면 `XxxList.tsx`·`XxxPage.tsx`, 팝업 `XxxPopup.tsx` (예: `PurchaseRequestRegistList.tsx`, `PurchaseRequestPopup.tsx`)
- 역할 파일(`.ts`): **접두어 없이 고정 이름** — 도메인은 폴더 경로가 나타냄
  - `api.ts` 조회·저장 Hook · `schema.ts` Zod 스키마 · `types.ts` 화면 전용 타입(서버 타입은 생성 코드) · `columns.ts` 그리드 열 정의 · `store.ts` 모듈 store
  - 대신 **export 이름은 도메인 접두어로 고유하게** (`usePurchaseRequests`, `PurchaseRequestFormSchema`, `PurchaseRequestDetail`) → 자동 import·검색 충돌 방지
  - 파일이 커지면 그때 화면별로 분리(`api.ts` → `registApi.ts` 등)하거나 하위 폴더로 나눔
- **업무 화면(`features/**`)에는 CSS 파일을 만들지 않음.** 모양은 공통 컴포넌트·`shared/**` CSS·CSS 변수로만 처리
  - 공통에 없는 모양이 필요하면 먼저 공통 컴포넌트를 추가하거나 넓힘 (예: 첨부파일 `shared/file/AttachFiles`, 로딩 `shared/page/PageLoading`, 버튼 여러 개는 `SectionHeader extra`에 `<>...</>`로 전달)
  - 한두 줄 여백 정도는 인라인 `style` 허용. 공통 CSS 클래스는 그 CSS를 import하는 공통 컴포넌트를 통해서만 사용
  - 예외: 업무 틀을 쓰지 않는 화면(로그인 `features/auth/LoginPage.css`)
- 파일명 대소문자만 바꿀 때 주의 (Windows는 대소문자 구분 안 함, Linux 빌드 서버는 구분)

## 화면 틀 / 메뉴 (상세: `ref/업무화면레이아웃.pptx`)
- 메뉴는 3단계(대메뉴 > 그룹 > 화면). `GET /menus`가 권한별 트리를 반환 (관리자 전체, 그 외 시스템관리 제외)
- **URL = 활성 탭.** 메뉴 열기는 항상 `useMdi().openMenu(menuId)` 사용. 탭은 숨김 처리로 화면 상태 유지(최대 15개)
- 로그인 후 기본 화면은 구매요청등록(`DEFAULT_MENU_ID`). '열린 메뉴 저장'이 있으면 그 탭들을 복원
- **새 화면 추가**: `features/<모듈>/.../XxxPage.tsx`(default export) 작성 → `app/screens.tsx`에 menuId로 등록. 라우터는 수정하지 않음
- 업무 화면 구조: `PageHeader`(actions) → `SearchPanel`(4열) → `SectionHeader` + `StdGrid`. 예시는 `PurchaseRequestRegistList.tsx`
- 조회: `handleSubmit`으로 Zod 검증 → 통과한 조건을 state에 확정 → 목록 Hook의 queryKey에 포함(`staleTime: 0`). `SearchPanel onSearch`로 Enter 조회. 필수 조건은 Form*의 `required`(표시만, 검증은 Zod)
- 폼 입력 컴포넌트는 `useId`로 라벨과 입력을 연결 (새 Form* 컴포넌트도 동일하게)
- **팝업은 `shared/popup/StdPopup`만 사용**(모달 레이어, 타이틀바 [닫기]+업무버튼, 이동·크기조절, 기본 창의 80%·최소 1000x800). 상세 항목 표는 `shared/page/DetailTable`. 예시는 `PurchaseRequestPopup.tsx`(상세조회·수정·등록 겸용). 데이터를 받은 뒤 정해지는 타이틀바 버튼은 `StdPopupActions`로 붙임
- 그리드 링크 열(`link: true`) 클릭은 `StdGrid`의 `onLinkClick`으로 처리
- **그리드 엑셀다운로드는 `app/page/ExcelDownloadButton`만 사용**: 목록 그리드의 `SectionHeader extra`(우측 상단)에 두고(구매요청 팝업처럼 상세 화면의 그리드에는 두지 않음) `gridRef`(StdGrid ref)·`gridName`(보통 SectionHeader 제목)을 넘김. 그리드에 보이는 그대로(숨김·순서·그룹 헤더·서식, 콤보 열은 코드명) 내려받고 파일명은 `메뉴명-그리드명YYYYMMDD.xlsx`. 내부는 `StdGridHandle.exportExcel`(jszip 동적 import)
- **첨부파일은 `shared/file/AttachFiles`만 사용** (드래그앤드롭·선택 삭제·다운로드·업로드 진행바). 업무 테이블에는 `attach_id`만 저장
  - 추가·삭제는 화면에만 두었다가 저장 버튼에서 `AttachFilesHandle.commit(attachId => 문서저장)`으로 반영(업로드 → 문서 저장 → 삭제). 변경 여부는 `isDirty()`. 예시는 `PurchaseRequestPopup.tsx`
  - 용량 한도는 `.env`의 `VITE_ATTACH_MAX_FILE_SIZE`·`VITE_ATTACH_MAX_TOTAL_SIZE` (백엔드 `app.attachment`와 같은 값으로 맞춤)
- 행마다 입력 가능 열이 다르면 `StdColumn.editable`에 함수(`(row) => boolean`), 일부 행만 체크하려면 `StdGrid`의 `isRowCheckable`. 예시는 `features/system/message/MessageList.tsx`
- 그리드 그룹 헤더(헤더 여러 줄)는 `StdGrid`의 `layout` prop(`StdLayoutItem[]`) 사용. 지정 시 layout에 넣은 열만 표시됨
- **그리드 개인화**: `StdGrid`의 `gridId`(필수, `'<menuId>.<그리드 이름>'`, 앱 전체 고유·변경 금지)로 사용자별 열 너비·순서·숨김을 서버(`/grid-settings/:gridId`)에 자동 저장/복원. 숨김·초기화는 헤더 우클릭 메뉴. 그룹 `name`도 저장 키이므로 바꾸지 않음

## API / 목(MSW)
- 기본은 **백엔드 연결**(`.env.development`의 `VITE_USE_MOCK=false`): `vite.config.ts`의 프록시가 `/api`를 `localhost:8080`으로 전달. 백엔드는 `../react-start-be` (Spring Boot, MSW 핸들러와 같은 경로·형식)
- 백엔드 없이 개발할 땐 `VITE_USE_MOCK=true` → 모든 API를 MSW로 처리 (개발 서버에서만, `msw/vite` 플러그인, 운영 빌드 제외). 새 API는 MSW 핸들러와 백엔드를 함께 맞춘다
- **API 명세의 기준은 백엔드**(springdoc, Swagger UI `localhost:8080/api/swagger-ui.html`). 프론트의 요청·응답 타입과 호출 함수는 orval로 생성
  - 새 API·변경: 백엔드 작업 → `pnpm api:fetch` → `pnpm api:gen` → 명세·생성 코드 함께 커밋. 생성 코드(`shared/api/generated`)는 손으로 고치지 않음
  - 호출 함수 이름 = 백엔드 operationId (예: `purchaseRequestSearch`), 타입 이름 = 백엔드 record (예: `PurchaseRequest`, 쿼리 파라미터는 `XxxParams`)
  - 생성 함수는 `shared/api/request.ts`(mutator)를 거쳐 `apiClient`로 호출 → 토큰·401 처리 동일. `apiClient`를 직접 부르지 않음
  - 서버 타입은 `shared/api/generated/model`에서 이름 그대로 import. 모듈 `types.ts`에는 화면 전용 타입(그리드 행, 팝업 대상 등)만 둔다
  - 생성 타입이 화면에 불편하면 생성 타입을 바탕으로 좁힌 타입을 만들어 `api.ts`에서 변환 (예: `features/auth/types.ts`의 `LoginResult`)
- 새 API = 생성 함수로 `features/<모듈>/api.ts`에 Hook 작성(queryKey·staleTime·무효화는 모듈이 관리) + `mocks/handlers/<모듈>.ts`(핸들러, `handlers/index.ts`에 등록, 생성 타입 사용)
- 샘플 계정·데이터는 `mocks/data/*.ts`에서만 관리. 오류 응답 형식은 `{ message }`
- 공통코드 `GET /codes/:groupCode`(`?useYn=Y`면 사용중 코드만). 데이터에는 코드값을 저장하고 화면에서 코드명으로 표시
  - 검색조건·입력 콤보: `FormCodeSelect`(사용여부 Y만) / 그리드: `StdColumn.codeGroup`(전체 코드로 표시, `editable`이면 사용여부 Y 코드에서 선택). 공통코드가 아닌 고정 목록은 `StdColumn.options`
- 샘플 계정: 관리자 `admin / 1111`(구글 OTP 사용), 일반현업 `user1 / 1111`(OTP 미사용)
- 로그인 2단계 인증: `POST /auth/login` 응답 `status`가 `OK` / `OTP_REQUIRED` / `OTP_SETUP_REQUIRED`(QR 등록) → `POST /auth/otp/verify`. 흐름은 `features/auth/types.ts` 상단. 목 OTP 등록 정보는 localStorage `mockdb.otp`(지우면 재등록)
  - TOTP 검증은 반드시 백엔드에서 (목은 `mocks/lib/totp.ts`). 화면은 QR 표시·6자리 전달·신뢰 기기 토큰 보관만

## 학습용 주석 규칙 (개발자가 React 입문자)
- 코드를 생성·수정할 때 **React 및 라이브러리의 주요 문법·사용법을 한국어 주석으로 함께 작성**
- 대상: JSX·props·Hook(useState/useEffect 등)·조건부 렌더링 같은 React 문법, 그리고 각 라이브러리 API(AntD, React Router, TanStack Query, Zustand, RHF, Zod, Axios, MSW)를 처음 쓰는 지점
- 방식: 파일 상단에 그 파일의 역할과 핵심 개념을 요약하고, 처음 등장하는 문법 옆에 "무엇을/왜" 짧게 설명. 같은 설명을 파일마다 장황하게 반복하지 말고 대표 파일 경로를 참조 (예: `// Hook 규칙은 LoginPage.tsx 상단 참고`)
- 자명한 코드(단순 대입, 변수명이 설명하는 내용)에는 주석을 달지 않음

## 코딩 규칙
- AntD 전역 설정은 `src/app/AppProviders.tsx`의 `ConfigProvider` token으로만 관리. message/modal은 `App.useApp()` 사용
- 폼은 RHF + Zod로 일원화. AntD `Form`의 `rules`는 쓰지 않음. 입력은 `shared/form`의 `Controller` 래퍼 컴포넌트 사용
- Zod 스키마 하나를 폼과 그리드 셀 검증에 공유 (`features/<모듈>/schema.ts`)
- 업무 화면은 `realgrid-react`를 직접 import하지 않고 공통 `<StdGrid>` 래퍼만 사용 (realgrid-react는 1.0 미만). 라이선스 키는 `.env.local`(커밋 금지)에 둠
- 레이아웃 색상·크기는 `src/index.css`의 CSS 변수(`--app-primary` 등)로 관리
- 서버 데이터는 컴포넌트 state에 복사하지 말고 TanStack Query로 조회·무효화
- **상태 공유(props drilling 방지)는 종류별로 한 곳에서만**
  - 화면 상태·기능(확정 검색조건, 선택 행, 열린 팝업, 조회·팝업 열기/닫기) → 모듈 store `features/<대메뉴>/<중메뉴>/store.ts`
    - `shared/store/createModuleStore(처음상태, 기능)`로 생성. 모듈의 각 화면 최상위에서 `useXxxStore.useModuleScreen()` 호출 → 모듈 탭이 모두 닫히면(로그아웃 포함) 자동 초기화
    - 처음 상태는 선택 값도 `popup: undefined`처럼 빠짐없이 적음. 읽을 때는 selector로 필요한 값만 (`useXxxStore((s) => s.popup)`)
    - 컴포넌트 밖에서 캐시를 다룰 땐 `shared/api/queryClient`를 import (예: 같은 조건 재조회)
  - 서버 데이터 → store에 넣지 않음. 하위 컴포넌트가 같은 조회 Hook을 다시 호출(같은 queryKey면 캐시 사용)
  - 입력 중인 폼 → RHF `FormProvider` + 하위에서 `useFormContext()` (control을 props로 넘기지 않음)
  - 예시: `features/purchase/request/store.ts`, `PurchaseRequestPopup.tsx`(`usePopupHeader`)
- 라이선스 키·API 주소 등 환경값은 `.env*`(`VITE_` 접두사)로 분리, 하드코딩 금지
