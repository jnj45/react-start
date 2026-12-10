/**
 * TanStack Query: 서버에서 가져온 데이터를 캐시하고 로딩/오류 상태를 관리하는 라이브러리.
 * QueryClient가 그 캐시 저장소이며, 앱 전체에서 하나만 만든다(컴포넌트 밖에 선언).
 * - staleTime: 조회 결과를 30초간 "신선"하다고 보고 같은 조회를 다시 요청하지 않음
 * - retry: 실패 시 1번만 재시도
 *
 * 컴포넌트 안에서는 useQueryClient()로 꺼내 쓰고, 컴포넌트 밖(업무모듈 store의 기능 등)에서는
 * 이 queryClient를 직접 import해서 쓴다 (예: features/purchase/request/store.ts의 재조회).
 */
import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});
