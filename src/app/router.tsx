/**
 * 라우터 설정: URL 경로 ↔ 화면 컴포넌트 매핑 (React Router 8)
 *
 * [핵심 개념]
 * - SPA는 페이지를 새로 받지 않고, URL이 바뀌면 React Router가 해당 컴포넌트로 화면을 교체한다.
 * - 라우트는 트리 구조로 중첩할 수 있다. 부모 라우트의 element는 공통 틀(권한 검사 등)을 그리고,
 *   그 안의 <Outlet /> 자리에 자식 라우트의 화면이 들어간다.
 * - path가 없는 라우트("레이아웃 라우트")는 URL에 영향을 주지 않고 자식들을 감싸기만 한다.
 *
 * [업무 화면 라우팅] 업무 화면은 여기에 하나씩 등록하지 않는다.
 *   로그인 후 모든 경로('*')를 MainLayout이 받고, URL에 맞는 메뉴를 MDI 탭으로 연다 (app/menu/useMdi.ts).
 *   새 화면은 app/screens.tsx에 등록한다.
 */
import { createBrowserRouter } from 'react-router';
import { LoginPage } from '../features/auth/LoginPage';
import { MainLayout } from './layout/MainLayout';
import { RequireAuth } from './RequireAuth';

export const router = createBrowserRouter([
  // 로그인 화면: 누구나 접근 가능
  { path: '/login', element: <LoginPage /> },
  {
    // RequireAuth가 로그인 여부를 검사 (미로그인 → /login으로 이동)
    element: <RequireAuth />,
    // '*': 위에서 일치하지 않은 모든 경로. 메뉴 경로(/purchase/request/register 등)가 여기로 온다.
    children: [{ path: '*', element: <MainLayout /> }],
  },
]);
