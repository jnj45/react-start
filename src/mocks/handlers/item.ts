/**
 * 품목 마스터 API 목 핸들러 (MSW 작성법은 handlers/auth.ts 상단 참고)
 * - GET /items?itemCode=&itemName=   품목검색. 두 조건 모두 부분 일치(포함), 대소문자 무시. 빈 값이면 조건 없음
 */
import { delay, http, HttpResponse } from 'msw';
import { itemMaster } from '../data/items';

const API = import.meta.env.VITE_API_BASE_URL;
const includes = (value: string, keyword: string) => value.toLowerCase().includes(keyword.toLowerCase());

export const itemHandlers = [
  http.get(`${API}/items`, async ({ request }) => {
    await delay(200);
    const q = new URL(request.url).searchParams;
    const itemCode = q.get('itemCode')?.trim() ?? '';
    const itemName = q.get('itemName')?.trim() ?? '';
    const rows = itemMaster.filter(
      (it) => (!itemCode || includes(it.itemCode, itemCode)) && (!itemName || includes(it.itemName, itemName)),
    );
    return HttpResponse.json(rows);
  }),
];
