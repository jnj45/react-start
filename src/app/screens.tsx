/**
 * 화면 등록부: menuId → 화면 컴포넌트
 *
 * [새 화면 추가 방법] 화면 컴포넌트를 default export로 만들고 아래 객체에 한 줄 추가한다.
 *   'menu.id.here': lazy(() => import('../features/모듈/화면/XxxPage')),
 * 등록되지 않은 메뉴는 '준비중' 화면이 표시된다.
 *
 * [React.lazy] 화면 코드를 처음 열 때 내려받도록(코드 분할) 한다.
 *   → 첫 로딩이 빨라지고, 무거운 RealGrid도 그리드 화면을 열 때만 로드된다.
 *   lazy 컴포넌트는 <Suspense fallback={로딩표시}>로 감싸야 한다 (MdiContent.tsx).
 */
import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

export const screens: Record<string, LazyExoticComponent<ComponentType>> = {
  'purchase.request.register': lazy(() => import('../features/purchase/request/PurchaseRequestRegistList')),
  'system.basic.message': lazy(() => import('../features/system/message/MessageList')),
};
