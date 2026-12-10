/**
 * 로그인 후 전체 화면 틀
 *
 *   ┌──────────────────────────────────────────┐
 *   │ AppHeader  (로고, 사용자, 로그아웃)          │
 *   │ Gnb        (상단 대메뉴 + 드롭다운)          │
 *   │ MdiTabBar  (홈, 열린 탭, 전체닫기, 저장)     │
 *   ├────┬─────────────────────────────────────┤
 *   │Lnb │ MdiContent (열린 탭 화면들)            │
 *   │    │ footer                               │
 *   └────┴─────────────────────────────────────┘
 *
 * 메뉴 데이터를 받기 전에는 로딩 표시만 보여준다.
 */
import { Result, Spin } from 'antd';
import { useMenus } from '../menu/api';
import { useMenuIndex } from '../menu/menuIndex';
import { useMdiRouteSync } from '../menu/useMdi';
import { AppHeader } from './AppHeader';
import { Gnb } from './Gnb';
import { Lnb } from './Lnb';
import { MdiContent } from './MdiContent';
import { MdiTabBar } from './MdiTabBar';
import './layout.css';

export function MainLayout() {
  const { isPending, isError } = useMenus();
  const index = useMenuIndex();
  useMdiRouteSync(index);

  return (
    <div className="app-shell">
      <AppHeader />
      <Gnb />
      <MdiTabBar />
      <div className="app-body">
        <Lnb />
        <main className="app-main">
          <div className="mdi-content">
            {isPending ? (
              <Spin style={{ display: 'block', marginTop: 120 }} />
            ) : isError ? (
              <Result status="error" title="메뉴를 불러오지 못했습니다." subTitle="잠시 후 다시 로그인해 주세요." />
            ) : (
              <MdiContent />
            )}
          </div>
          <footer className="app-footer">COPYRIGHT © ALL RIGHTS RESERVED.</footer>
        </main>
      </div>
    </div>
  );
}
