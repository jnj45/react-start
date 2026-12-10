/**
 * 앱 시작점 (index.html의 <script src="/src/main.tsx">가 이 파일을 실행)
 *
 * [핵심 개념]
 * - React 앱은 index.html의 <div id="root"> 하나에 화면 전체를 그린다 (SPA: Single Page Application).
 * - .tsx = TypeScript + JSX. JSX는 JS 안에 HTML처럼 생긴 문법으로 화면을 표현한 것이며,
 *   빌드 시 일반 JS 함수 호출로 변환된다. <App /> 처럼 대문자로 시작하는 태그는 "컴포넌트"다.
 * - 컴포넌트를 감싸는 구조(Provider > Router > 화면)를 "컴포넌트 트리"라고 한다.
 *   바깥 컴포넌트가 안쪽 컴포넌트 전체에 기능(테마, 캐시, 라우팅 등)을 제공한다.
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { AppProviders } from './app/AppProviders';
import { router } from './app/router';
// CSS 파일도 import하면 Vite가 페이지에 자동으로 적용한다.
import './index.css';

/**
 * 백엔드 구현 전까지 개발 서버의 모든 API를 MSW(Mock Service Worker)로 처리.
 * MSW는 브라우저의 네트워크 요청을 가로채서 mocks/handlers에 정의한 가짜 응답을 돌려준다.
 * 그래서 화면 코드는 실제 서버가 있는 것처럼 axios로 호출하면 된다.
 */
async function enableMocking() {
  // import.meta.env: Vite가 .env 파일 값을 넣어주는 객체. DEV는 `pnpm dev` 실행 시 true.
  if (!import.meta.env.DEV || import.meta.env.VITE_USE_MOCK !== 'true') return;
  // 동적 import(await import(...)): 필요할 때만 모듈을 불러온다 → 운영 빌드에 MSW 코드가 포함되지 않음.
  // 'virtual:msw'는 vite.config.ts의 msw() 플러그인이 만들어 주는 가상 모듈이다.
  const { network } = await import('virtual:msw');
  const { handlers } = await import('./mocks/handlers');
  network.configure({
    handlers,
    // 핸들러가 없는 요청 처리: API 요청(/api/...)만 콘솔에 경고하고,
    // 페이지 이동·정적 파일·개발 도구 요청은 조용히 실제 서버로 보낸다.
    onUnhandledFrame({ frame, defaults }) {
      const request = (frame.data as { request?: Request }).request;
      if (request && new URL(request.url).pathname.startsWith(`${import.meta.env.VITE_API_BASE_URL}/`)) {
        defaults.warn();
      }
    },
  });
  await network.enable();
}

// MSW 준비가 끝난 뒤에 화면을 그린다. (먼저 그리면 첫 API 요청이 가로채지지 않을 수 있음)
enableMocking().then(() => {
  // createRoot(...).render(JSX): 지정한 DOM 요소 안에 React 컴포넌트 트리를 그린다.
  // `!`는 TypeScript에게 "이 값은 null이 아니다"라고 알려주는 non-null 단언.
  createRoot(document.getElementById('root')!).render(
    // StrictMode: 개발 모드에서만 동작하는 검사 도구. 잠재적 버그를 찾기 위해
    // 컴포넌트를 일부러 두 번 렌더링하므로 console.log가 두 번 찍혀도 정상이다.
    <StrictMode>
      <AppProviders>
        {/* JSX 안의 주석은 이렇게 중괄호로 감싼다. RouterProvider가 URL에 맞는 화면을 보여준다. */}
        <RouterProvider router={router} />
      </AppProviders>
    </StrictMode>,
  );
});
