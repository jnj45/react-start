/**
 * 그리드 개인화 설정 API 목 핸들러 (API 설명은 shared/grid/api.ts, MSW 작성법은 handlers/auth.ts 상단 참고)
 *
 * [저장 위치] 실제 서버의 DB 대신 브라우저 localStorage에 보관한다.
 *   다른 목 데이터(즐겨찾기 등)는 새로고침하면 초기화되지만, 이 기능은 "다시 로그인해도 유지"를
 *   확인할 수 있어야 하므로 localStorage를 DB처럼 쓴다. 비우려면 개발자도구에서 아래 키를 삭제.
 */
import { http, HttpResponse } from 'msw';
import { initialGridSettings } from '../data/gridSettings';
import { findUserByToken } from './auth';
import type { GridSettings } from '../../shared/grid/api';

const API = import.meta.env.VITE_API_BASE_URL;
const STORAGE_KEY = 'mock-db.grid-settings';
const unauthorized = () => HttpResponse.json({ message: '인증이 만료되었습니다.' }, { status: 401 });

type Store = Record<string, Record<string, GridSettings>>;

function load(): Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Store) : structuredClone(initialGridSettings);
  } catch {
    return structuredClone(initialGridSettings);
  }
}

function save(store: Store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // 저장 공간이 없거나 막힌 경우: 목이므로 무시 (메모리에도 없으므로 다음 조회 시 기본 배치)
  }
}

export const gridSettingsHandlers = [
  http.get<{ gridId: string }>(`${API}/grid-settings/:gridId`, ({ request, params }) => {
    const user = findUserByToken(request.headers.get('Authorization'));
    if (!user) return unauthorized();
    return HttpResponse.json(load()[user.userId]?.[params.gridId] ?? null);
  }),

  http.put<{ gridId: string }, GridSettings>(`${API}/grid-settings/:gridId`, async ({ request, params }) => {
    const user = findUserByToken(request.headers.get('Authorization'));
    if (!user) return unauthorized();
    const body = await request.json();
    if (!Array.isArray(body?.layout)) {
      return HttpResponse.json({ message: '그리드 설정 형식이 올바르지 않습니다.' }, { status: 400 });
    }
    const store = load();
    store[user.userId] = { ...store[user.userId], [params.gridId]: { layout: body.layout } };
    save(store);
    return new HttpResponse(null, { status: 204 });
  }),

  http.delete<{ gridId: string }>(`${API}/grid-settings/:gridId`, ({ request, params }) => {
    const user = findUserByToken(request.headers.get('Authorization'));
    if (!user) return unauthorized();
    const store = load();
    if (store[user.userId]) {
      delete store[user.userId][params.gridId];
      save(store);
    }
    return new HttpResponse(null, { status: 204 });
  }),
];
