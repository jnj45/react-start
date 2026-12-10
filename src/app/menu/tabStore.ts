/**
 * MDI 탭 전역 상태 (Zustand 사용법은 features/auth/authStore.ts 상단 참고)
 *
 * - 열린 탭의 menuId 목록만 보관한다.
 * - "현재 활성 탭"은 따로 저장하지 않고 주소창 URL로 판단한다 (useMdi.ts).
 *   → 브라우저 뒤로가기/앞으로가기, 새로고침, URL 직접 입력이 탭과 자연스럽게 맞물린다.
 */
import { create } from 'zustand';

/** 동시에 열 수 있는 최대 탭 수 */
export const MAX_TABS = 15;

/** 로그인 후 기본으로 열리는 화면 (구매요청등록). 홈 버튼도 이 화면을 연다. */
export const DEFAULT_MENU_ID = 'purchase.request.register';

type TabState = {
  openIds: string[];
  addTab: (menuId: string) => void;
  removeTab: (menuId: string) => void;
  setTabs: (menuIds: string[]) => void;
  clear: () => void;
};

export const useTabStore = create<TabState>()((set) => ({
  openIds: [],
  // set에 함수를 넘기면 현재 상태(state)를 받아 새 상태를 계산할 수 있다.
  // 배열은 push로 직접 바꾸지 말고 [...기존, 새값]처럼 "새 배열"을 만들어야 변경이 감지된다.
  addTab: (menuId) =>
    set((state) => (state.openIds.includes(menuId) ? state : { openIds: [...state.openIds, menuId] })),
  removeTab: (menuId) => set((state) => ({ openIds: state.openIds.filter((id) => id !== menuId) })),
  setTabs: (menuIds) => set({ openIds: menuIds }),
  clear: () => set({ openIds: [] }),
}));
