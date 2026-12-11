/**
 * 메뉴·즐겨찾기 API 목 핸들러
 * - GET    /menus              로그인 사용자의 권한별 메뉴 트리 (관리자: 전체 / 그 외: 시스템관리 제외)
 * - GET    /favorites          즐겨찾기 menuId 목록
 * - PUT    /favorites/:menuId  즐겨찾기 등록
 * - DELETE /favorites/:menuId  즐겨찾기 해제
 * MSW 핸들러 작성법은 handlers/auth.ts 상단 참고.
 */
import { delay, http, HttpResponse } from 'msw';
import { ADMIN_ONLY_MENU_IDS, allMenus } from '../data/menus';
import { initialFavorites } from '../data/favorites';
import { findUserByToken } from './auth';
import type { MenuNode } from '../../shared/api/generated/model';
import type { MockUser } from '../data/users';

const API = import.meta.env.VITE_API_BASE_URL;
const unauthorized = () => HttpResponse.json({ message: '인증이 만료되었습니다.' }, { status: 401 });

// 즐겨찾기 저장소(브라우저 메모리). 새로고침하면 초기 샘플데이터로 돌아간다.
const favoriteStore = new Map(Object.entries(initialFavorites).map(([userId, ids]) => [userId, [...ids]]));

function menusFor(user: MockUser): MenuNode[] {
  return user.role === 'ADMIN' ? allMenus : allMenus.filter((m) => !ADMIN_ONLY_MENU_IDS.includes(m.menuId));
}

/** 트리에서 화면(말단) 메뉴의 menuId를 모두 모은다 (재귀) */
function leafIds(nodes: MenuNode[]): string[] {
  return nodes.flatMap((n) => (n.children ? leafIds(n.children) : [n.menuId]));
}

export const menuHandlers = [
  http.get(`${API}/menus`, async ({ request }) => {
    const user = findUserByToken(request.headers.get('Authorization'));
    if (!user) return unauthorized();
    await delay(200);
    return HttpResponse.json(menusFor(user));
  }),

  http.get(`${API}/favorites`, ({ request }) => {
    const user = findUserByToken(request.headers.get('Authorization'));
    if (!user) return unauthorized();
    return HttpResponse.json(favoriteStore.get(user.userId) ?? []);
  }),

  // `:menuId`는 경로 변수. http.put<{ menuId: string }>로 params의 타입을 지정한다.
  http.put<{ menuId: string }>(`${API}/favorites/:menuId`, ({ request, params }) => {
    const user = findUserByToken(request.headers.get('Authorization'));
    if (!user) return unauthorized();
    if (!leafIds(menusFor(user)).includes(params.menuId)) {
      return HttpResponse.json({ message: '즐겨찾기할 수 없는 메뉴입니다.' }, { status: 404 });
    }
    const ids = favoriteStore.get(user.userId) ?? [];
    if (!ids.includes(params.menuId)) favoriteStore.set(user.userId, [...ids, params.menuId]);
    return new HttpResponse(null, { status: 204 });
  }),

  http.delete<{ menuId: string }>(`${API}/favorites/:menuId`, ({ request, params }) => {
    const user = findUserByToken(request.headers.get('Authorization'));
    if (!user) return unauthorized();
    const ids = favoriteStore.get(user.userId) ?? [];
    favoriteStore.set(
      user.userId,
      ids.filter((id) => id !== params.menuId),
    );
    return new HttpResponse(null, { status: 204 });
  }),
];
