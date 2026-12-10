/**
 * 앱 전체에 공통 기능을 제공하는 Provider 모음
 *
 * [핵심 개념: Provider와 Context]
 * - React는 데이터를 부모 → 자식으로 props를 통해 전달한다. 깊은 곳까지 일일이 넘기기 번거로운
 *   공통 값(테마, 언어, 캐시 등)은 "Context"로 트리 전체에 공유하며, 이를 제공하는 컴포넌트를 Provider라 부른다.
 * - <ConfigProvider> 안쪽의 모든 AntD 컴포넌트는 여기서 정한 테마·로케일을 자동으로 따른다.
 */
// `import type`은 타입만 가져온다(실행 코드에는 포함되지 않음).
// ReactNode = JSX로 그릴 수 있는 모든 것(태그, 문자열, 숫자, null 등)의 타입.
import type { ReactNode } from 'react';
// `App as AntApp`: 이름이 겹치지 않도록 import하면서 이름을 바꾼다.
import { ConfigProvider, App as AntApp, theme } from 'antd';
import koKR from 'antd/locale/ko_KR';
import dayjs from 'dayjs';
import 'dayjs/locale/ko';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '../shared/api/queryClient';

// Day.js(날짜 라이브러리) 전역 언어 설정. AntD DatePicker도 내부적으로 Day.js를 사용한다.
dayjs.locale('ko');

// TanStack Query 캐시 저장소(QueryClient)는 shared/api/queryClient.ts에서 하나만 만든다

/**
 * [컴포넌트 문법]
 * - 컴포넌트 = JSX를 반환하는 함수. 이름은 반드시 대문자로 시작한다.
 * - 함수의 매개변수가 props(부모가 넘겨준 값)이며, 보통 `{ children }`처럼 구조 분해로 받는다.
 * - children: <AppProviders>...여기...</AppProviders> 사이에 넣은 내용이 자동으로 들어오는 특별한 prop.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    // JSX 속성값에 JS 값을 넣을 때는 {중괄호}를 쓴다. theme={{...}}는 바깥 {}가 JS 표현식, 안쪽 {}가 객체.
    <ConfigProvider
      locale={koKR}
      theme={{
        // compactAlgorithm: 컨트롤 높이·여백을 줄여 한 화면에 많은 데이터를 보여주는 고밀도 테마
        algorithm: [theme.defaultAlgorithm, theme.compactAlgorithm],
        // token: 사내 브랜드 색, 글자 크기 등 디자인 값을 한곳에서 관리 (화면에서 직접 색상 지정 금지)
        token: { colorPrimary: '#1d4ed8', fontSize: 13, borderRadius: 4 },
      }}
    >
      {/* AntD <App>: 하위 컴포넌트에서 App.useApp()으로 message/modal을 테마가 적용된 채로 쓰게 해준다. */}
      <AntApp>
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </AntApp>
    </ConfigProvider>
  );
}
