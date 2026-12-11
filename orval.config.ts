/**
 * orval 설정: 백엔드 OpenAPI 명세 → API 타입·호출 함수 자동 생성. 실행: pnpm api:gen
 *
 * [흐름]
 *   1) pnpm api:fetch  백엔드(react-start-be)의 명세를 openapi/api-docs.json 에 저장 (scripts/fetch-openapi.mjs)
 *   2) pnpm api:gen    그 파일을 읽어 src/shared/api/generated/ 를 다시 만든다 (기존 내용은 지우고 새로 생성)
 *   → 명세 파일과 생성 코드는 모두 커밋한다. 생성 코드는 손으로 고치지 않는다 (다음 생성 때 덮어씀).
 *
 * [생성 결과]
 *   generated/endpoints.ts  API마다 호출 함수 1개. 이름 = 백엔드 operationId (예: purchaseRequestSearch)
 *   generated/model/*.ts    요청·응답 타입 1개당 파일 1개 (예: PurchaseRequest, PurchaseRequestSearchParams)
 *   → 업무 모듈은 index를 통해 import: import { purchaseRequestSearch, type PurchaseRequest } from '.../shared/api/generated'
 *
 * TanStack Query Hook은 생성하지 않는다. 각 모듈의 api.ts에서 이 함수들로 직접 만든다
 * (queryKey 규칙·staleTime·캐시 무효화·폼 값 → 요청 파라미터 변환을 모듈이 관리).
 */
import { defineConfig } from 'orval';

export default defineConfig({
  api: {
    input: { target: './openapi/api-docs.json' },
    output: {
      mode: 'single', // 호출 함수를 한 파일(endpoints.ts)에 모은다
      target: 'src/shared/api/generated/endpoints.ts',
      schemas: 'src/shared/api/generated/model',
      client: 'axios-functions', // axios 호출 함수만 생성 (React Query Hook 없음)
      clean: true, // 생성 전에 generated 폴더를 비운다 → 백엔드에서 삭제된 API·타입이 남지 않음
      formatter: 'prettier', // 프로젝트 .prettierrc 로 정리
      urlEncodeParameters: true, // 경로 변수를 encodeURIComponent로 감싼다 (예: gridId의 특수문자)
      override: {
        // 생성 파일 상단 주석. 기본값은 명세 설명 전체를 파일마다 반복하므로 짧게 바꾼다
        header: (info) => [
          `${info.title} ${info.version} — orval 자동 생성. 직접 수정하지 말고 pnpm api:gen 으로 다시 생성`,
        ],
        // 생성 함수가 axios 대신 공통 apiClient(토큰·401 처리)로 호출하게 한다 → shared/api/request.ts
        mutator: { path: 'src/shared/api/request.ts', name: 'apiRequest' },
        // 명세의 enum을 문자열 유니온 타입으로 ('DRAFT' | 'REQUEST'). 실행 코드(객체)는 만들지 않는다
        enumGenerationType: 'union',
      },
    },
  },
});
