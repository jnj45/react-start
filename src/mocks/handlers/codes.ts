/**
 * 공통코드 API 목 핸들러
 *   GET /codes/:groupCode            → 전체 코드 (사용여부 무관)
 *   GET /codes/:groupCode?useYn=Y    → 사용여부가 Y인 코드만
 */
import { http, HttpResponse } from 'msw';
import { codeGroups } from '../data/codes';

const API = import.meta.env.VITE_API_BASE_URL;

export const codeHandlers = [
  http.get<{ groupCode: string }>(`${API}/codes/:groupCode`, ({ params, request }) => {
    const codes = codeGroups[params.groupCode];
    if (!codes) return HttpResponse.json({ message: `없는 코드그룹입니다: ${params.groupCode}` }, { status: 404 });

    // [MSW] 경로 변수는 params, 쿼리스트링(?useYn=Y)은 request.url에서 꺼낸다.
    const useYn = new URL(request.url).searchParams.get('useYn');
    return HttpResponse.json(useYn ? codes.filter((c) => c.useYn === useYn) : codes);
  }),
];
