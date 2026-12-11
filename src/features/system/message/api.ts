/**
 * 메시지관리 API Hook (useQuery 사용법은 features/auth/api.ts, useMutation은 features/purchase/request/api.ts 참고)
 * 호출 함수(messageSearch 등)와 타입은 백엔드 명세에서 자동 생성된 것을 쓴다 (orval.config.ts)
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { messageRefreshCache, messageSave, messageSearch } from '../../../shared/api/generated/endpoints';
import type { SaveMessage } from '../../../shared/api/generated/model';
import type { MessageSearch } from './schema';

/** 목록 조회 캐시 키. 같은 조건으로 다시 조회할 때도 쓴다 (store.ts의 applySearch) */
export const messageListKey = (search: MessageSearch) => ['messages', 'list', search];

/**
 * 메시지 목록 조회. search가 바뀌면(= [조회]로 새 조건을 확정하면) 자동으로 다시 조회한다.
 * 화면은 이 결과를 처음 값으로 그리드에서 고치다가 저장한다 → 조회 결과가 새로 오면 그리드를 그 값으로 되돌린다.
 *   그래서 사용자가 고치는 중에 저절로 다시 조회되지 않게 하고, 다시 조회하면 항상 "새 배열"을 받는다.
 */
export function useMessages(search: MessageSearch) {
  return useQuery({
    queryKey: messageListKey(search),
    // 빈 값은 보내지 않는다 (|| undefined → 쿼리스트링에서 빠짐). 서버도 빈 값은 조건 없음으로 처리
    queryFn: () =>
      messageSearch({
        messageCode: search.messageCode.trim() || undefined,
        messageContent: search.messageContent.trim() || undefined,
      }),
    placeholderData: keepPreviousData,
    staleTime: 0,
    // 다른 창에 갔다 오거나 네트워크가 다시 연결돼도 자동 재조회하지 않는다 (입력 중인 그리드가 초기화되지 않도록)
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    // [structuralSharing: false] 기본값(true)은 다시 조회한 결과가 이전과 같으면 "같은 배열"을 돌려준다.
    //   화면은 배열이 바뀌었을 때 그리드를 되돌리므로, 내용이 같아도 새 배열을 받아야 [조회]로 변경사항을 버릴 수 있다.
    structuralSharing: false,
  });
}

/**
 * 메시지 저장 (POST /messages) — 새 행과 수정한 행을 한 번에 보낸다.
 *   행마다 messageId가 없으면 등록, 있으면 수정. 서버가 한 트랜잭션으로 처리해 한 행이라도 실패하면 아무것도 저장하지 않는다.
 * 성공하면 목록을 다시 조회하고, 실패하면 목록을 그대로 두어 그리드의 입력값이 남는다 (고쳐서 다시 [저장]).
 * 결과는 { createdCount, updatedCount } (등록·수정 건수)
 */
export function useSaveMessages() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (messages: SaveMessage[]) => messageSave({ messages }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['messages'] }),
  });
}

/** 서버의 메시지 캐시를 DB 기준으로 즉시 갱신 (DB를 직접 고친 경우용. 등록·수정은 서버가 알아서 갱신) */
export function useRefreshMessageCache() {
  return useMutation({ mutationFn: () => messageRefreshCache() });
}
