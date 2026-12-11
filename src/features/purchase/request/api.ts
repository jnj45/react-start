/**
 * 구매요청 API Hook (useQuery 사용법은 features/auth/api.ts 상단 참고)
 * 호출 함수(purchaseRequestSearch 등)와 타입은 백엔드 명세에서 자동 생성된 것을 쓴다 (orval.config.ts)
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  purchaseRequestCreate,
  purchaseRequestFindDetail,
  purchaseRequestFindItems,
  purchaseRequestSearch,
  purchaseRequestUpdate,
} from '../../../shared/api/generated/endpoints';
import type { PurchaseRequestSaveRequest, PurchaseRequestSearchParams } from '../../../shared/api/generated/model';
import type { PurchaseRequestSearch } from './schema';

/** 목록 조회 캐시 키. 같은 조건으로 다시 조회할 때도 쓴다 (store.ts의 search) */
export const purchaseRequestListKey = (search: PurchaseRequestSearch) => ['purchase-requests', 'list', search];

/**
 * 구매요청 목록 조회. search가 바뀌면(= 조회 버튼으로 새 조건을 확정하면) 자동으로 다시 조회한다.
 * [queryKey에 조건 포함] 조건마다 캐시가 따로 저장되고, 조건이 바뀌면 TanStack Query가 새로 요청한다.
 */
export function usePurchaseRequests(search: PurchaseRequestSearch) {
  return useQuery({
    queryKey: purchaseRequestListKey(search),
    queryFn: () => {
      // 폼 값 → 쿼리스트링. 기간 배열은 From/To 두 값으로 나누고, 나머지는 그대로 보낸다.
      // [구조 분해 + 나머지] reqDate만 꺼내고 나머지 필드는 rest 객체로 모은다.
      const { reqDate, ...rest } = search;
      // 빈 문자열('전체')도 그대로 보내지만 서버에서 빈 값은 조건 없음으로 처리한다.
      // 타입을 PurchaseRequestSearchParams(생성 타입)로 적어 두면 서버 파라미터 이름과 다를 때 컴파일 오류가 난다
      const params: PurchaseRequestSearchParams = { ...rest, reqDateFrom: reqDate[0], reqDateTo: reqDate[1] };
      return purchaseRequestSearch(params);
    },
    // 새 조건으로 조회하는 동안 이전 결과를 계속 보여 준다 (그리드가 잠깐 비는 깜빡임 방지)
    placeholderData: keepPreviousData,
    // 전역 기본값(30초) 대신 0: 30초 안에 같은 조건으로 돌아와도 캐시만 보여 주지 않고 항상 서버에 다시 요청
    staleTime: 0,
  });
}

/** 구매요청 상세 조회 (상세조회 팝업). prNo가 없으면 조회하지 않는다. */
export function usePurchaseRequestDetail(prNo: string | undefined) {
  return useQuery({
    queryKey: ['purchase-requests', prNo, 'detail'],
    // prNo!: [non-null 단언] enabled가 prNo 있을 때만 실행하므로 여기서는 undefined가 아니다
    queryFn: () => purchaseRequestFindDetail(prNo!),
    enabled: !!prNo,
  });
}

/** 선택한 구매요청의 품목 조회. prNo가 없으면 조회하지 않는다. */
export function usePurchaseRequestItems(prNo: string | undefined) {
  return useQuery({
    queryKey: ['purchase-requests', prNo, 'items'],
    queryFn: () => purchaseRequestFindItems(prNo!),
    enabled: !!prNo, // enabled가 false면 쿼리를 실행하지 않는다 (조건부 조회)
  });
}

/**
 * 구매요청 등록 (임시저장 / 구매요청). 서버가 구매요청번호를 채번해 돌려준다.
 * [useMutation] 등록·수정·삭제처럼 서버 데이터를 "바꾸는" 요청에 쓴다 (조회는 useQuery).
 *   mutate(값) 또는 mutateAsync(값)로 실행하고, isPending으로 처리 중인지 알 수 있다.
 * [invalidateQueries] 성공하면 'purchase-requests'로 시작하는 캐시를 모두 "오래됨"으로 표시한다.
 *   지금 화면에 보이는 구매요청 목록은 자동으로 다시 조회된다 (목록 재조회를 화면에서 따로 부르지 않아도 됨).
 */
export function useSavePurchaseRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: PurchaseRequestSaveRequest) => purchaseRequestCreate(body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['purchase-requests'] }),
  });
}

/**
 * 작성중 구매요청 수정 (상세조회 팝업의 [저장] / [구매요청]). 본인이 작성한 작성중 건만 서버가 허용한다.
 * 성공하면 목록·상세·품목 캐시를 모두 무효화 → 목록이 다시 조회되고, 다시 열면 바뀐 내용이 보인다.
 */
export function useUpdatePurchaseRequest(prNo: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: PurchaseRequestSaveRequest) => purchaseRequestUpdate(prNo, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['purchase-requests'] }),
  });
}
