/**
 * react-start API v1 — orval 자동 생성. 직접 수정하지 말고 pnpm api:gen 으로 다시 생성
 */

export type PurchaseRequestSearchParams = {
  /** 구매요청일자 시작 YYYY-MM-DD */
  reqDateFrom: string;
  /** 구매요청일자 끝 YYYY-MM-DD (시작일부터 1년 이내) */
  reqDateTo: string;
  /** 회사 (공통코드 COMPANY). 빈 값이면 전체 */
  company?: string;
  /** 구매요청상태 (공통코드 PR_STATUS). 빈 값이면 전체 */
  prStatus?: string;
  /** 품목구분 (공통코드 ITEM_TYPE). 빈 값이면 전체 */
  itemType?: string;
  /** 요청구분 (공통코드 REQ_TYPE). 빈 값이면 전체 */
  reqType?: string;
  /** 결재상태 (공통코드 APPROVAL_STATUS). 빈 값이면 전체 */
  approvalStatus?: string;
  /** 구매요청자명 (부분 일치) */
  requester?: string;
  /** 요청부서명 (부분 일치) */
  reqDept?: string;
  /** 구매담당자명 (부분 일치) */
  buyer?: string;
  /** 구매요청번호 (부분 일치) */
  prNo?: string;
  /** 구매요청명 (부분 일치) */
  prName?: string;
  /** 품목명. 품목 중 하나라도 포함하면 조회 (부분 일치) */
  itemName?: string;
};
