/** 품목 마스터 API 데이터 타입 (TypeScript 타입 문법은 features/auth/types.ts 참고) */

/** GET /items 품목검색 결과의 한 행 */
export type Item = {
  itemCode: string; // 품목코드
  itemName: string; // 품목명
  spec: string; // 규격
  reqUnit: string; // 신청단위
  orderUnit: string; // 발주단위
  minOrderQty: number; // 최소발주수량
  orderConvQty: number; // 발주환산수량 (품목 마스터 값. 화면에서 계산하지 않고 그대로 표시)
};

/** 품목검색 조건 */
export type ItemSearch = {
  itemCode: string;
  itemName: string;
};
