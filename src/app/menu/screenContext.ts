/**
 * 현재 화면(탭)의 메뉴 정보를 하위 컴포넌트에 전달하는 Context
 *
 * [createContext / useContext]
 * - createContext(기본값)로 Context를 만들고, <ScreenContext value={값}>로 감싸면
 *   그 안의 모든 컴포넌트가 useContext(ScreenContext)로 값을 꺼낼 수 있다 (props를 일일이 넘기지 않아도 됨).
 * - MdiContent가 탭마다 해당 메뉴 정보로 감싸 주므로, 화면 안의 PageHeader는
 *   자신이 어떤 메뉴인지(제목, 위치 경로, 즐겨찾기 대상) 자동으로 알 수 있다.
 */
import { createContext, useContext } from 'react';
import type { MenuLeaf } from './types';

export const ScreenContext = createContext<MenuLeaf | null>(null);

export function useCurrentMenu(): MenuLeaf {
  const menu = useContext(ScreenContext);
  if (!menu) throw new Error('useCurrentMenu는 MDI 탭 화면 안에서만 사용할 수 있습니다.');
  return menu;
}
