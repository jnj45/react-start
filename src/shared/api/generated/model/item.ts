/**
 * react-start API v1 — orval 자동 생성. 직접 수정하지 말고 pnpm api:gen 으로 다시 생성
 */

export interface Item {
  /** 품목코드 */
  itemCode: string;
  /** 품목명 */
  itemName: string;
  /** 규격 */
  spec: string;
  /** 신청단위 */
  reqUnit: string;
  /** 발주단위 */
  orderUnit: string;
  /** 최소발주수량 */
  minOrderQty: number;
  /** 발주환산수량 (신청단위 1개가 발주단위로 몇 개인지) */
  orderConvQty: number;
}
