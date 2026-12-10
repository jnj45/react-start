/**
 * MDI(탭) 동작 Hook 모음
 *
 * [동작 원리] "URL이 곧 활성 탭"
 *   메뉴 클릭 → navigate(메뉴 path) → URL 변경 → useMdiRouteSync가 감지해 탭 추가
 *   탭 클릭   → navigate(탭 path)    → 해당 탭이 활성
 * 그래서 메뉴를 여는 모든 곳(GNB, 전체메뉴, 메뉴맵, 즐겨찾기, 홈 버튼)은 useMdi().openMenu만 호출하면 된다.
 *
 * [useEffect] 렌더링이 끝난 "뒤에" 실행할 작업(외부와 동기화)을 등록하는 Hook.
 *   useEffect(() => { 실행할 코드 }, [의존값들]) → 의존값이 바뀔 때마다 다시 실행된다.
 *   여기서는 "URL이 바뀌면 탭 목록을 맞춘다"는 동기화에 사용한다.
 *
 * [useRef] 렌더링과 무관하게 값을 보관하는 상자(.current). 값이 바뀌어도 리렌더링되지 않는다.
 *   여기서는 "최초 1회 복원을 이미 했는지" 표시용으로 사용한다.
 */
import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { App } from 'antd';
import { useAuthStore } from '../../features/auth/authStore';
import { useMenuIndex, type MenuIndex } from './menuIndex';
import { loadOpenMenus, saveOpenMenus } from './openMenusStorage';
import { DEFAULT_MENU_ID, MAX_TABS, useTabStore } from './tabStore';

/** 탭 열기/닫기/저장 등 MDI 조작 함수와 현재 상태를 제공한다. */
export function useMdi() {
  const navigate = useNavigate();
  const location = useLocation();
  const { message } = App.useApp();
  const index = useMenuIndex();
  const userId = useAuthStore((s) => s.user?.userId);
  const openIds = useTabStore((s) => s.openIds);
  const addTab = useTabStore((s) => s.addTab);
  const removeTab = useTabStore((s) => s.removeTab);
  const setTabs = useTabStore((s) => s.setTabs);

  // 현재 URL에 해당하는 메뉴가 열려 있으면 그것이 활성 탭
  const current = index?.byPath.get(location.pathname);
  const activeId = current && openIds.includes(current.menuId) ? current.menuId : undefined;

  const openMenu = (menuId: string) => {
    const leaf = index?.byId.get(menuId);
    if (!leaf) return;
    if (!openIds.includes(menuId) && openIds.length >= MAX_TABS) {
      message.warning(`메뉴는 최대 ${MAX_TABS}개까지 열 수 있습니다. 사용하지 않는 탭을 닫아 주세요.`);
      return;
    }
    // 탭을 먼저 추가하고 이동해야 URL이 바뀌는 순간 화면이 비지 않는다.
    addTab(menuId);
    navigate(leaf.path);
  };

  const closeTab = (menuId: string) => {
    const i = openIds.indexOf(menuId);
    removeTab(menuId);
    if (menuId === activeId) {
      // 활성 탭을 닫으면 오른쪽 탭, 없으면 왼쪽 탭으로 이동
      const nextId = openIds[i + 1] ?? openIds[i - 1];
      const next = nextId ? index?.byId.get(nextId) : undefined;
      navigate(next ? next.path : '/');
    }
  };

  const closeAll = () => {
    setTabs([]);
    navigate('/');
  };

  const saveOpenTabs = () => {
    if (!userId) return;
    const ok = saveOpenMenus(userId, { menuIds: openIds, activeId });
    if (!ok) message.error('브라우저 저장소를 사용할 수 없어 저장하지 못했습니다.');
    else if (openIds.length === 0) message.info('저장된 메뉴를 비웠습니다.');
    else message.success(`열린 메뉴 ${openIds.length}개를 저장했습니다. 다음 로그인 시 자동으로 열립니다.`);
  };

  return { index, openIds, activeId, openMenu, closeTab, closeAll, saveOpenTabs };
}

/**
 * URL ↔ 탭 동기화. MainLayout에서 한 번만 호출한다.
 * - 최초 1회: 저장된 열린 메뉴 복원(없으면 구매요청등록) + 현재 URL의 메뉴 열기
 * - 이후: URL이 메뉴 경로로 바뀌면(뒤로가기 등) 그 메뉴 탭을 추가
 * - 메뉴가 아닌 주소인데 열린 탭이 있으면 마지막 탭으로 이동 (빈 화면 방지)
 */
export function useMdiRouteSync(index: MenuIndex | undefined) {
  const location = useLocation();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const userId = useAuthStore((s) => s.user?.userId);
  const addTab = useTabStore((s) => s.addTab);
  const setTabs = useTabStore((s) => s.setTabs);
  const restored = useRef(false);

  useEffect(() => {
    if (!index) return; // 메뉴 조회 전에는 아무것도 하지 않음
    const current = index.byPath.get(location.pathname);

    if (!restored.current) {
      restored.current = true;
      const saved = userId ? loadOpenMenus(userId) : null;
      // 권한이 없어졌거나 사라진 메뉴는 제외
      const ids = (saved?.menuIds ?? []).filter((id) => index.byId.has(id));
      if (ids.length === 0 && index.byId.has(DEFAULT_MENU_ID)) ids.push(DEFAULT_MENU_ID);
      if (current && !ids.includes(current.menuId)) ids.push(current.menuId);
      setTabs(ids);

      if (!current) {
        // 권한이 없거나 없는 메뉴 주소로 들어온 경우 알려준다 ('/'는 정상 진입)
        if (location.pathname !== '/') message.warning('접근할 수 없는 메뉴입니다. 기본 화면으로 이동합니다.');
        const activeId = saved?.activeId && ids.includes(saved.activeId) ? saved.activeId : ids[0];
        const target = activeId ? index.byId.get(activeId) : undefined;
        if (target) navigate(target.path, { replace: true });
      }
      return;
    }

    if (current) {
      addTab(current.menuId);
      return;
    }
    // getState(): 의존값 목록에 넣지 않고 현재 탭 목록을 읽는다 (탭이 바뀔 때마다 이 effect가 돌지 않게)
    const lastId = useTabStore.getState().openIds.at(-1);
    const last = lastId ? index.byId.get(lastId) : undefined;
    if (last) navigate(last.path, { replace: true });
  }, [index, location.pathname, userId, addTab, setTabs, navigate, message]);
}
