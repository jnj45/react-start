/**
 * 품목 마스터 API Hook (useQuery 사용법은 features/auth/api.ts 상단 참고)
 */
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../shared/api/client';
import type { Item, ItemSearch } from './types';

/**
 * 품목검색. search가 undefined면 조회하지 않는다 (팝업을 열고 [조회]를 누르기 전).
 * 조건은 모두 부분 일치(포함)이며, 비어 있으면 전체 품목을 조회한다.
 */
export function useItems(search: ItemSearch | undefined) {
  return useQuery({
    queryKey: ['items', 'list', search],
    queryFn: () => apiClient.get<Item[]>('/items', { params: search }).then((r) => r.data),
    enabled: !!search,
    placeholderData: keepPreviousData,
    staleTime: 0, // 조회 버튼을 누를 때마다 서버에 다시 요청 (구매요청 목록과 같은 규칙)
  });
}
