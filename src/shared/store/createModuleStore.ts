/**
 * 업무모듈 store 만들기 (Zustand). 모듈 = features/<대메뉴>/<중메뉴> (예: purchase/request)
 *
 * [왜 쓰나 — props drilling 줄이기]
 *   화면 → 팝업 → 팝업 안의 영역…으로 같은 값(검색조건, 선택 행, 팝업 열기/닫기 함수)을 props로
 *   여러 단계 넘기는 대신, 모듈 store에 두고 필요한 컴포넌트가 직접 꺼내 쓴다.
 *   같은 모듈의 다른 화면(탭)도 같은 store를 보므로 상태·기능을 함께 쓸 수 있다.
 *
 * [넣는 것 / 넣지 않는 것]
 *   - 넣는다: 화면 상태(확정한 검색조건, 선택한 행, 열린 팝업 대상)와 그 상태를 바꾸는 기능(액션)
 *   - 넣지 않는다: 서버 데이터(목록·상세) → TanStack Query, 입력 중인 폼 값 → React Hook Form
 *
 * [초기화 시점] 모듈의 화면 탭이 "모두" 닫히면 처음 상태로 되돌린다.
 *   각 화면이 useModuleScreen()을 호출해 "열려 있음"을 알리고, 마지막 화면이 닫힐 때 reset한다.
 *   로그아웃하면 탭이 모두 닫히므로 함께 초기화된다 (이전 사용자의 조건이 남지 않음).
 *
 * 사용 예) features/purchase/request/store.ts
 *   export const usePurchaseRequestStore = createModuleStore(
 *     () => ({ search: defaultSearch(), popup: undefined }),         // 처음 상태 (초기화 때마다 다시 계산)
 *     (set, get) => ({ closePopup: () => set({ popup: undefined }) }), // 기능
 *   );
 *   화면:   usePurchaseRequestStore.useModuleScreen();
 *   읽기:   const popup = usePurchaseRequestStore((s) => s.popup);   // selector로 필요한 값만 구독 (authStore.ts 참고)
 */
import { useEffect } from 'react';
import { create, type StoreApi } from 'zustand';

export function createModuleStore<S extends object, A extends object>(
  /** 처음 상태를 만드는 함수. 선택 값도 `popup: undefined`처럼 빠짐없이 적어야 초기화 때 지워진다 */
  initialState: () => S,
  /** 기능(액션). set으로 상태를 바꾸고 get()으로 현재 상태를 읽는다 */
  actions: (set: StoreApi<S & A>['setState'], get: StoreApi<S & A>['getState']) => A,
) {
  // [S & A] 상태와 기능을 합친 타입. store 하나에 둘 다 담는다
  const useStore = create<S & A>()((set, get) => ({ ...initialState(), ...actions(set, get) }));

  /** 처음 상태로 되돌린다. set은 넘긴 필드만 바꾸므로(병합) 기능(액션)은 그대로 남는다 */
  const reset = () => useStore.setState(initialState() as Partial<S & A>);

  // 지금 열려 있는(화면에 붙어 있는) 모듈 화면 수. 컴포넌트 밖 변수라 화면끼리 공유된다
  let openScreens = 0;

  /** 모듈의 각 화면(탭) 최상위 컴포넌트에서 한 번 호출한다 */
  function useModuleScreen() {
    // [useEffect(함수, [])] 화면이 처음 붙을 때 실행하고, return한 함수는 화면이 사라질 때(탭 닫기) 실행된다
    //   개발 모드 StrictMode는 붙였다 뗐다 다시 붙이므로 처음에 reset이 한 번 더 일어나지만 처음 상태라 영향 없다
    useEffect(() => {
      openScreens += 1;
      return () => {
        openScreens -= 1;
        if (openScreens === 0) reset();
      };
    }, []);
  }

  // Object.assign: Hook 함수(useStore)에 reset·useModuleScreen을 붙여 하나로 export한다
  return Object.assign(useStore, { reset, useModuleScreen });
}
