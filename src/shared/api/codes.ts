/**
 * 공통코드 조회 Hook
 *
 * 사용 예)
 *   useCodes('PR_STATUS', { activeOnly: true })  → 사용여부 Y인 코드만 (검색조건 콤보박스용)
 *   useCodes('PR_STATUS')                        → 전체 코드 (그리드처럼 저장된 값을 이름으로 보여줄 때)
 *   useCodeGroups(['PR_STATUS', 'ITEM_TYPE'])     → 여러 코드그룹을 한 번에 (전체 코드)
 */
import { useQueries, useQuery } from '@tanstack/react-query';
import { apiClient } from './client';

export type CodeItem = {
  code: string;
  name: string;
  /** 사용여부. 'N'은 새로 선택할 수는 없지만 기존 데이터 표시에는 필요 */
  useYn: 'Y' | 'N';
};

type CodeOptions = { activeOnly?: boolean };

// queryKey·queryFn을 한 곳에서 만들어 useCodes / useCodeGroups가 같은 캐시를 공유하게 한다.
function codeQuery(groupCode: string, { activeOnly = false }: CodeOptions = {}) {
  return {
    // queryKey에 변수를 넣으면 조건별로 캐시가 따로 저장된다. (그룹 × 전체/사용중)
    queryKey: ['codes', groupCode, activeOnly ? 'Y' : 'ALL'],
    queryFn: () =>
      apiClient
        // [Axios] params 객체는 쿼리스트링으로 바뀐다 → /codes/PR_STATUS?useYn=Y (undefined 값은 생략됨)
        .get<CodeItem[]>(`/codes/${groupCode}`, { params: { useYn: activeOnly ? 'Y' : undefined } })
        .then((r) => r.data),
    staleTime: Infinity, // 공통코드는 자주 바뀌지 않으므로 한 번 조회한 값을 계속 사용
  };
}

export function useCodes(groupCode: string, options?: CodeOptions) {
  return useQuery(codeQuery(groupCode, options));
}

/** 코드값 하나를 코드명으로 바꿔 준다 (조회 화면의 글자 표시용). 예) useCodeName('PR_STATUS', 'RECEIVED') → '접수' */
export function useCodeName(groupCode: string, code: string | undefined) {
  const { data = [] } = useCodes(groupCode);
  return data.find((c) => c.code === code)?.name ?? code ?? '';
}

/**
 * 여러 코드그룹(전체 코드)을 조회해 { codeMap: { 그룹코드: CodeItem[] }, isPending } 형태로 돌려준다.
 * [useQueries] 개수가 정해지지 않은 여러 쿼리를 한 번에 실행할 때 사용.
 *   Hook은 반복문 안에서 호출할 수 없으므로(useQuery를 for 안에서 X) 이 Hook을 쓴다.
 * combine: 각 쿼리 결과 배열을 원하는 모양으로 합친다.
 */
export function useCodeGroups(groupCodes: string[]) {
  return useQueries({
    queries: groupCodes.map((g) => codeQuery(g)),
    combine: (results) => ({
      codeMap: Object.fromEntries(groupCodes.map((g, i) => [g, results[i].data ?? []])) as Record<string, CodeItem[]>,
      // 하나라도 아직 첫 응답을 받지 못했으면 true
      isPending: results.some((r) => r.isPending),
    }),
  });
}
