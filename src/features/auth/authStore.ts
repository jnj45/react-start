/**
 * 로그인 세션 전역 상태 (Zustand)
 *
 * [Zustand 핵심]
 * - 여러 화면이 함께 쓰는 "클라이언트 상태"(로그인 사용자, 열린 탭, 메뉴 등)를 보관하는 저장소(store).
 * - create(...)로 만든 useAuthStore는 Hook이다. 컴포넌트에서 사용:
 *     const user = useAuthStore((s) => s.user);   // selector로 필요한 값만 구독
 *   → 구독한 값이 바뀌면 해당 컴포넌트만 자동으로 다시 그려진다.
 * - 컴포넌트 밖(axios 인터셉터 등 일반 함수)에서는 Hook을 쓸 수 없으므로
 *     useAuthStore.getState().accessToken
 *   처럼 getState()로 현재 값을 읽는다 (shared/api/client.ts 참고).
 *
 * [주의] 서버에서 조회한 업무 데이터(구매요청 목록 등)는 여기 넣지 않고 TanStack Query로 관리한다.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { AuthUser } from '../../shared/api/generated/model';

// 스토어가 가진 값(상태)과 그 값을 바꾸는 함수(액션)의 타입
type AuthState = {
  accessToken: string | null;
  user: AuthUser | null;
  setAuth: (accessToken: string, user: AuthUser) => void;
  clear: () => void;
};

// create<타입>()(...) 형태로 쓴다 (TypeScript 사용 시 Zustand 권장 문법).
export const useAuthStore = create<AuthState>()(
  // persist 미들웨어: 상태를 브라우저 저장소에 자동 저장·복원 → 새로고침해도 로그인 유지.
  // sessionStorage를 써서 브라우저 탭을 닫으면 세션이 사라지게 했다.
  persist(
    // set: 상태를 바꾸는 함수. 넘긴 필드만 바뀌고 나머지는 유지된다.
    // React 상태는 직접 수정(state.user = ...)하지 말고 반드시 set으로 "새 값"을 넣어야 화면이 갱신된다.
    (set) => ({
      accessToken: null,
      user: null,
      setAuth: (accessToken, user) => set({ accessToken, user }),
      clear: () => set({ accessToken: null, user: null }),
    }),
    { name: 'auth', storage: createJSONStorage(() => sessionStorage) }, // name: 저장소에 쓰일 키 이름
  ),
);
