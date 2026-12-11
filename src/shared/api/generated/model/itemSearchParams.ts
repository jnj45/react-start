/**
 * react-start API v1 — orval 자동 생성. 직접 수정하지 말고 pnpm api:gen 으로 다시 생성
 */

export type ItemSearchParams = {
  /** 품목코드 (부분 일치) */
  itemCode?: string;
  /** 품목명 (부분 일치, 대소문자 무시) */
  itemName?: string;
};
