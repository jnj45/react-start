/**
 * 구매요청등록 화면의 그리드 열 정의 (StdColumn 형식은 shared/grid/StdGrid.tsx 참고)
 * 화면 컴포넌트에서 분리해 두면 열 추가·순서 변경 시 이 파일만 보면 된다.
 */
import type { StdColumn } from '../../../shared/grid/StdGrid';
import type { PurchaseRequest, PurchaseRequestItem } from '../../../shared/api/generated/model';
import type { PurchaseRequestItemRow } from './types';

/** 등록현황 목록. 앞 5개 열(상태~구매요청명)은 고정 */
export const REQUEST_FIXED_COLS = 5;
export const requestColumns: StdColumn<PurchaseRequest>[] = [
  // codeGroup: 셀에는 코드('RECEIVED')가 들어 있고 화면에는 코드명('접수')이 콤보박스로 표시된다 (편집 불가)
  { name: 'prStatus', header: '구매요청상태', width: 80, codeGroup: 'PR_STATUS' },
  { name: 'itemType', header: '품목구분', width: 70, codeGroup: 'ITEM_TYPE' },
  { name: 'reqType', header: '요청구분', width: 70, codeGroup: 'REQ_TYPE' },
  { name: 'prNo', header: '구매요청번호', width: 110, link: true },
  { name: 'prName', header: '구매요청명', width: 320, align: 'left' },
  { name: 'dueDate', header: '납품기한', width: 90 },
  { name: 'contractStart', header: '계약시작일', width: 90 },
  { name: 'contractEnd', header: '계약종료일', width: 90 },
  { name: 'inOut', header: '내/외자', width: 60, codeGroup: 'IN_OUT' },
  { name: 'reqDept', header: '요청부서', width: 100, align: 'left' },
  { name: 'requester', header: '구매요청자', width: 80 },
  { name: 'reqDate', header: '요청일자', width: 90 },
  { name: 'buyer', header: '구매담당자', width: 80 },
  { name: 'receiptDate', header: '접수일자', width: 90 },
  { name: 'approvalStatus', header: '결재상태', width: 80, codeGroup: 'APPROVAL_STATUS' },
];

/** 구매요청품목. 앞 3개 열(진행상태~품목명)은 고정 */
export const ITEM_FIXED_COLS = 3;
export const itemColumns: StdColumn<PurchaseRequestItem>[] = [
  { name: 'progressStatus', header: '구매진행상태', width: 90 },
  { name: 'itemCode', header: '품목코드', width: 90 },
  { name: 'itemName', header: '품목명', width: 220, align: 'left' },
  { name: 'spec', header: '규격', width: 150, align: 'left' },
  { name: 'reqUnit', header: '신청단위', width: 70 },
  { name: 'orderUnit', header: '발주단위', width: 70 },
  { name: 'qty', header: '요청수량', width: 80, align: 'right', type: 'number' },
  { name: 'deliveryPlace', header: '납품장소', width: 130, align: 'left' },
  { name: 'model', header: '모델명', width: 120, align: 'left' },
  { name: 'remark', header: '비고', width: 140, align: 'left' },
];

/** 팝업(상세조회·등록)의 구매요청품목. 앞 3개 열은 고정 */
export const POPUP_ITEM_FIXED_COLS = 3;

/** 상세조회 팝업의 구매요청품목. 최소발주수량·발주환산수량이 추가된다 */
export const detailItemColumns: StdColumn<PurchaseRequestItem>[] = [
  { name: 'progressStatus', header: '구매진행상태', width: 100 },
  { name: 'itemCode', header: '품목코드', width: 90 },
  { name: 'itemName', header: '품목명', width: 220, align: 'left' },
  { name: 'spec', header: '규격', width: 160, align: 'left' },
  { name: 'reqUnit', header: '신청단위', width: 70 },
  { name: 'orderUnit', header: '발주단위', width: 70 },
  { name: 'minOrderQty', header: '최소발주수량', width: 90, align: 'right', type: 'number' },
  { name: 'orderConvQty', header: '발주환산수량', width: 90, align: 'right', type: 'number' },
  { name: 'qty', header: '요청수량', width: 80, align: 'right', type: 'number' },
  { name: 'deliveryPlace', header: '납품장소', width: 130, align: 'left' },
  { name: 'model', header: '모델명', width: 120, align: 'left' },
  { name: 'remark', header: '비고', width: 140, align: 'left' },
];

/**
 * 등록 팝업의 구매요청품목. 상세조회와 같은 열 배치에 입력 가능 열(editable)과 필수 표시(required)만 다르다.
 * 품목정보·구매진행상태는 품목검색에서 가져온 값이라 수정할 수 없다. 검증 규칙은 schema.ts의 PurchaseRequestItemSchema.
 */
export const registerItemColumns: StdColumn<PurchaseRequestItemRow>[] = [
  { name: 'progressStatus', header: '구매진행상태', width: 100 },
  { name: 'itemCode', header: '품목코드', width: 90 },
  { name: 'itemName', header: '품목명', width: 220, align: 'left' },
  { name: 'spec', header: '규격', width: 160, align: 'left' },
  { name: 'reqUnit', header: '신청단위', width: 70 },
  { name: 'orderUnit', header: '발주단위', width: 70 },
  { name: 'minOrderQty', header: '최소발주수량', width: 90, align: 'right', type: 'number' },
  { name: 'orderConvQty', header: '발주환산수량', width: 90, align: 'right', type: 'number' },
  { name: 'qty', header: '요청수량', width: 80, align: 'right', type: 'number', editable: true, required: true },
  { name: 'deliveryPlace', header: '납품장소', width: 130, align: 'left', editable: true, required: true },
  { name: 'model', header: '모델명', width: 120, align: 'left', editable: true },
  { name: 'remark', header: '비고', width: 140, align: 'left', editable: true },
];
