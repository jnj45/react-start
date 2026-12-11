/**
 * react-start API v1 — orval 자동 생성. 직접 수정하지 말고 pnpm api:gen 으로 다시 생성
 */

/**
 * 저장할 구매요청품목. 순번·구매진행상태는 서버가 정한다
 */
export interface SaveItem {
  /** 품목코드 */
  itemCode: string;
  /** 품목명 */
  itemName: string;
  /** 규격 */
  spec?: string;
  /** 신청단위 */
  reqUnit?: string;
  /** 발주단위 */
  orderUnit?: string;
  /** 최소발주수량 (없으면 0) */
  minOrderQty?: number;
  /** 발주환산수량 (없으면 1) */
  orderConvQty?: number;
  /** 요청수량 (0보다 커야 함) */
  qty: number;
  /** 납품장소 */
  deliveryPlace: string;
  /** 모델 */
  model?: string;
  /** 비고 */
  remark?: string;
}
