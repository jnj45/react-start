/**
 * react-start API v1 — orval 자동 생성. 직접 수정하지 말고 pnpm api:gen 으로 다시 생성
 */

export interface PurchaseRequestItem {
  /** 순번 (1부터) */
  seq: number;
  /** 구매진행상태 (코드가 아닌 표시용 이름) */
  progressStatus: string;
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
  /** 발주환산수량 */
  orderConvQty: number;
  /** 요청수량 */
  qty: number;
  /** 납품장소 */
  deliveryPlace: string;
  /** 모델 */
  model: string;
  /** 비고 */
  remark: string;
}
