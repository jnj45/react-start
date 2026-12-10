/**
 * 구매요청 모듈 store (features/purchase/request). 모듈 안의 화면·팝업이 함께 쓰는 화면 상태와 기능.
 * 만드는 방법·초기화 시점·넣지 않는 것은 shared/store/createModuleStore.ts 상단 참고.
 *
 *   상태  search        [조회]로 확정한 검색조건 → 목록 Hook(usePurchaseRequests)의 조건
 *         selectedPrNo  목록에서 선택한 구매요청번호 → 품목 그리드 조회
 *         popup         열린 구매요청 팝업 대상 (신규등록 / 상세조회). undefined = 닫힘
 *   기능  applySearch, selectPrNo, openNew, openDetail, closePopup
 *
 * 사용 예) const openDetail = usePurchaseRequestStore((s) => s.openDetail);
 *         컴포넌트 밖에서는 usePurchaseRequestStore.getState().closePopup()
 */
import { queryClient } from '../../../shared/api/queryClient';
import { createModuleStore } from '../../../shared/store/createModuleStore';
import { purchaseRequestListKey } from './api';
import { defaultSearch, type PurchaseRequestSearch } from './schema';
import type { PurchaseRequestPopupTarget } from './types';

type State = {
  search: PurchaseRequestSearch;
  selectedPrNo: string | undefined;
  popup: PurchaseRequestPopupTarget | undefined;
};

type Actions = {
  /** 검증을 통과한 검색조건을 확정해 조회한다. 조건이 그대로면 같은 조건으로 다시 조회 */
  applySearch: (values: PurchaseRequestSearch) => void;
  selectPrNo: (prNo: string | undefined) => void;
  /** 신규등록 팝업 열기. 회사는 등록 화면에서 바꿀 수 없다 */
  openNew: (company: string) => void;
  /** 상세조회 팝업 열기 */
  openDetail: (prNo: string) => void;
  closePopup: () => void;
};

export const usePurchaseRequestStore = createModuleStore<State, Actions>(
  // 처음 상태. 초기화할 때마다 다시 호출되므로 기본 요청일자도 "그때" 기준 최근 1개월이 된다
  () => ({ search: defaultSearch(), selectedPrNo: undefined, popup: undefined }),
  (set, get) => ({
    applySearch: (values) => {
      // 조건이 같으면 queryKey도 같아서 자동 재조회가 일어나지 않는다 → 캐시에 직접 다시 조회를 요청
      if (JSON.stringify(values) === JSON.stringify(get().search)) {
        void queryClient.refetchQueries({ queryKey: purchaseRequestListKey(values) });
      } else {
        set({ search: values }); // 조건이 바뀌면 목록 Hook의 queryKey가 바뀌어 자동으로 조회된다
      }
    },
    selectPrNo: (prNo) => set({ selectedPrNo: prNo }),
    openNew: (company) => set({ popup: { mode: 'new', company } }),
    openDetail: (prNo) => set({ popup: { mode: 'detail', prNo } }),
    closePopup: () => set({ popup: undefined }),
  }),
);
