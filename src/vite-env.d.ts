/**
 * 타입 선언 파일(.d.ts): 실행 코드 없이 TypeScript에게 타입 정보만 알려준다.
 * - /// <reference types="..." />: 라이브러리가 제공하는 전역 타입을 불러옴
 *   (vite/client → import.meta.env, CSS/이미지 import 타입 / msw/vite/client → 'virtual:msw' 모듈 타입)
 * - ImportMetaEnv: .env 파일에 VITE_ 변수를 추가하면 여기에도 추가해야 자동완성·타입 검사가 된다.
 */
/// <reference types="vite/client" />
/// <reference types="msw/vite/client" />

interface ImportMetaEnv {
  /** API 기본 경로 (예: /api) */
  readonly VITE_API_BASE_URL: string;
  /** 'true'이면 개발 서버에서 MSW로 모든 API를 처리 */
  readonly VITE_USE_MOCK: string;
  readonly VITE_REALGRID_LICENSE?: string;
  /** 첨부파일 1개 최대 용량 (예: 20MB). 백엔드 app.attachment.max-file-size 와 같게 */
  readonly VITE_ATTACH_MAX_FILE_SIZE: string;
  /** 첨부파일 ID 하나의 전체 최대 용량 (예: 100MB). 백엔드 app.attachment.max-total-size 와 같게 */
  readonly VITE_ATTACH_MAX_TOTAL_SIZE: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
