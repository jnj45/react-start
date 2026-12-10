/**
 * 라우트 가드: 로그인하지 않은 사용자가 보호된 화면에 들어오지 못하게 막는다.
 * router.tsx에서 보호할 라우트들을 이 컴포넌트의 children으로 둔다.
 */
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuthStore } from '../features/auth/authStore';

export function RequireAuth() {
  // Zustand 스토어에서 필요한 값만 꺼낸다(selector). 이 값이 바뀔 때만 이 컴포넌트가 다시 그려진다.
  // 스토어 정의와 사용법은 features/auth/authStore.ts 참고.
  const accessToken = useAuthStore((s) => s.accessToken);
  // useLocation: 현재 URL 정보(pathname, search 등)를 돌려주는 React Router Hook.
  // (Hook = "use"로 시작하는 React 함수. 사용 규칙은 features/auth/LoginPage.tsx 상단 참고)
  const location = useLocation();

  // [조건부 렌더링] 컴포넌트는 그냥 JS 함수이므로 if문으로 상황에 따라 다른 JSX를 반환하면 된다.
  if (!accessToken) {
    // state: 이동하면서 함께 넘기는 값. 로그인 후 원래 가려던 화면으로 돌아가기 위해 현재 경로를 전달.
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  // <Outlet />: router.tsx에서 이 라우트의 children으로 정의한 화면이 그려지는 자리.
  return <Outlet />;
}
