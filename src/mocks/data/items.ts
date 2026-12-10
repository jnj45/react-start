/**
 * 품목 마스터 샘플데이터 (MSW 전용) — 품목검색 공통팝업(GET /items)과 구매요청 샘플 품목에서 사용
 *
 * model(모델명)은 구매요청 샘플 품목을 만들 때만 쓰는 예시 값이다.
 * 품목검색 결과에는 포함하지 않는다 (모델명은 구매요청 품목에서 사용자가 입력).
 */
import type { PurchaseRequestItem } from '../../features/purchase/request/types';
import type { Item } from '../../features/master/item/types';

export type ItemSeed = Pick<
  PurchaseRequestItem,
  'itemCode' | 'itemName' | 'spec' | 'reqUnit' | 'orderUnit' | 'model' | 'minOrderQty' | 'orderConvQty'
>;

// 품목구분별 품목. 구매요청 샘플데이터(purchaseRequests.ts)는 여기서 몇 개씩 골라 품목 목록을 만든다.
export const itemPool: Record<string, ItemSeed[]> = {
  GOODS: [
    {
      itemCode: '002031',
      itemName: 'A4 복사용지',
      spec: '80g 2,500매/박스',
      reqUnit: 'BOX',
      orderUnit: 'BOX',
      model: '',
      minOrderQty: 5,
      orderConvQty: 1,
    },
    {
      itemCode: '002118',
      itemName: '사무용 의자',
      spec: '메쉬형',
      reqUnit: 'EA',
      orderUnit: 'EA',
      model: 'CH-2200',
      minOrderQty: 1,
      orderConvQty: 1,
    },
    {
      itemCode: '002204',
      itemName: '레이저 프린터 토너',
      spec: '검정 / 3,000매',
      reqUnit: 'EA',
      orderUnit: 'EA',
      model: 'TN-3480',
      minOrderQty: 2,
      orderConvQty: 1,
    },
    {
      itemCode: '002310',
      itemName: '27인치 모니터',
      spec: 'QHD / IPS',
      reqUnit: 'EA',
      orderUnit: 'EA',
      model: 'MN-27Q5',
      minOrderQty: 1,
      orderConvQty: 1,
    },
    {
      itemCode: '002377',
      itemName: '사무용 책상',
      spec: '1400x700',
      reqUnit: 'EA',
      orderUnit: 'EA',
      model: 'DK-1407',
      minOrderQty: 1,
      orderConvQty: 1,
    },
    {
      itemCode: '002415',
      itemName: '볼펜',
      spec: '0.5mm 흑색',
      reqUnit: 'EA',
      orderUnit: 'BOX',
      model: '',
      minOrderQty: 1,
      orderConvQty: 12,
    },
  ],
  CONSTRUCTION: [
    {
      itemCode: '001019',
      itemName: '종합 건축 공사',
      spec: '연면적 1,200㎡',
      reqUnit: '식',
      orderUnit: '식',
      model: '',
      minOrderQty: 1,
      orderConvQty: 1,
    },
    {
      itemCode: '001044',
      itemName: '전기 설비 공사',
      spec: '수변전 설비 증설',
      reqUnit: '식',
      orderUnit: '식',
      model: '',
      minOrderQty: 1,
      orderConvQty: 1,
    },
    {
      itemCode: '001052',
      itemName: '소방 설비 보강',
      spec: '스프링클러 교체',
      reqUnit: '식',
      orderUnit: '식',
      model: '',
      minOrderQty: 1,
      orderConvQty: 1,
    },
    {
      itemCode: '001073',
      itemName: '방수 공사',
      spec: '옥상 우레탄 방수',
      reqUnit: '㎡',
      orderUnit: '㎡',
      model: '',
      minOrderQty: 100,
      orderConvQty: 1,
    },
  ],
  SERVICE: [
    {
      itemCode: '003008',
      itemName: '시설 경비 용역',
      spec: '24시간 2인 1조',
      reqUnit: '월',
      orderUnit: '월',
      model: '',
      minOrderQty: 6,
      orderConvQty: 1,
    },
    {
      itemCode: '003015',
      itemName: '청소 용역',
      spec: '사무동 3개층',
      reqUnit: '월',
      orderUnit: '월',
      model: '',
      minOrderQty: 6,
      orderConvQty: 1,
    },
    {
      itemCode: '003027',
      itemName: '전산 유지보수',
      spec: '서버 12식',
      reqUnit: '월',
      orderUnit: '월',
      model: '',
      minOrderQty: 12,
      orderConvQty: 1,
    },
  ],
  ASSET: [
    {
      itemCode: '004002',
      itemName: '업무용 노트북',
      spec: '14인치 / 16GB',
      reqUnit: 'EA',
      orderUnit: 'EA',
      model: 'NB-1416',
      minOrderQty: 1,
      orderConvQty: 1,
    },
    {
      itemCode: '004011',
      itemName: '지게차',
      spec: '2.5톤 전동식',
      reqUnit: '대',
      orderUnit: '대',
      model: 'FL-25E',
      minOrderQty: 1,
      orderConvQty: 1,
    },
  ],
};

/** 품목검색용 품목 마스터 (품목코드 순). flat(): 품목구분별 배열을 하나로 펼친다. model은 넣지 않는다 */
export const itemMaster: Item[] = Object.values(itemPool)
  .flat()
  .map((s) => ({
    itemCode: s.itemCode,
    itemName: s.itemName,
    spec: s.spec,
    reqUnit: s.reqUnit,
    orderUnit: s.orderUnit,
    minOrderQty: s.minOrderQty,
    orderConvQty: s.orderConvQty,
  }))
  .sort((a, b) => a.itemCode.localeCompare(b.itemCode));
