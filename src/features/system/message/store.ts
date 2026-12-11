/**
 * 메시지관리 모듈 store (features/system/message).
 * 만드는 방법·초기화 시점·넣지 않는 것은 shared/store/createModuleStore.ts 상단 참고.
 *
 *   상태  search       [조회]로 확정한 검색조건 → 목록 Hook(useMessages)의 조건
 *   기능  applySearch
 *
 * 그리드에서 고치는 중인 행은 저장 전까지 화면(MessageList)의 state로 둔다 (입력 중인 데이터라 store에 넣지 않음).
 */
import { queryClient } from '../../../shared/api/queryClient';
import { createModuleStore } from '../../../shared/store/createModuleStore';
import { messageListKey } from './api';
import { defaultMessageSearch, type MessageSearch } from './schema';

type State = {
  search: MessageSearch;
};

type Actions = {
  /** 검색조건을 확정해 조회한다. 조건이 그대로면 같은 조건으로 다시 조회 */
  applySearch: (values: MessageSearch) => void;
};

export const useMessageStore = createModuleStore<State, Actions>(
  () => ({ search: defaultMessageSearch() }),
  (set, get) => ({
    applySearch: (values) => {
      // 조건이 같으면 queryKey도 같아서 자동 재조회가 일어나지 않는다 → 캐시에 직접 다시 조회를 요청
      if (JSON.stringify(values) === JSON.stringify(get().search)) {
        void queryClient.refetchQueries({ queryKey: messageListKey(values) });
      } else {
        set({ search: values });
      }
    },
  }),
);
