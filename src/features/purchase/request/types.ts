/** 구매요청 API 데이터 타입 (TypeScript 타입 문법은 features/auth/types.ts 참고) */

/** GET /purchase-requests 목록의 한 행 */
export type PurchaseRequest = {
  prNo: string; // 구매요청번호
  prStatus: string; // 구매요청상태 (공통코드 PR_STATUS)
  itemType: string; // 품목구분 (공통코드 ITEM_TYPE)
  reqType: string; // 요청구분 (공통코드 REQ_TYPE)
  prName: string; // 구매요청명
  dueDate: string; // 납품기한
  contractStart: string; // 계약시작일
  contractEnd: string; // 계약종료일
  inOut: string; // 내/외자 (공통코드 IN_OUT)
  reqDept: string; // 요청부서
  requester: string; // 구매요청자
  reqDate: string; // 요청일자
  buyer: string; // 구매담당자
  receiptDate: string; // 접수일자
  approvalStatus: string; // 결재상태 (공통코드 APPROVAL_STATUS)
};

export type Attachment = {
  fileId: string;
  fileName: string;
  size: number; // byte
};

/**
 * GET /purchase-requests/:prNo 상세조회
 * [교차 타입 &] 두 타입의 필드를 모두 가진 타입. 목록 필드 + 상세에만 있는 필드
 */
export type PurchaseRequestDetail = PurchaseRequest & {
  requesterId: string; // 구매요청자 사용자ID (본인 여부 확인용 — 작성중 건은 본인만 수정 가능)
  company: string; // 회사 (공통코드 COMPANY)
  contractType: string; // 계약유형 (공통코드 CONTRACT_TYPE)
  currency: string; // 예산 통화 (공통코드 CURRENCY)
  budget: number; // 예산 금액
  approvalNo: string; // 결재번호 (상신 전이면 '')
  remark: string; // 비고 (최대 1,000 Byte)
  attachments: Attachment[]; // 첨부파일
};

/** GET /purchase-requests/:prNo/items 품목의 한 행 */
export type PurchaseRequestItem = {
  seq: number;
  progressStatus: string; // 구매진행상태
  itemCode: string; // 품목코드
  itemName: string; // 품목명
  spec: string; // 규격
  reqUnit: string; // 신청단위
  orderUnit: string; // 발주단위
  minOrderQty: number; // 최소발주수량
  orderConvQty: number; // 발주환산수량 (신청단위 1개가 발주단위로 몇 개인지)
  qty: number; // 요청수량
  deliveryPlace: string; // 납품장소
  model: string; // 모델명
  remark: string; // 비고
};

/**
 * 등록 팝업의 품목 그리드 한 행. 요청수량은 사용자가 입력하기 전까지 비어 있으므로 null을 허용한다.
 * [Omit<타입, 키>] 지정한 필드를 뺀 타입. 뺀 뒤 & 로 qty를 다른 타입으로 다시 붙인다.
 */
export type PurchaseRequestItemRow = Omit<PurchaseRequestItem, 'qty'> & { qty: number | null };

/**
 * 저장 구분: DRAFT → 상태 작성중으로 저장 (등록 팝업 [임시저장], 수정 팝업 [저장])
 *           REQUEST → 상태 REQUESTED(구매요청)로 저장 ([구매요청])
 */
export type SaveAction = 'DRAFT' | 'REQUEST';

/**
 * POST /purchase-requests 구매요청 등록, PUT /purchase-requests/:prNo 수정 — 요청 본문 (둘이 같은 모양)
 * 구매요청자·요청부서는 보내지 않는다 → 서버가 로그인 토큰으로 정한다 (다른 사람 이름으로 등록 방지).
 * 수정 시 회사는 바꿀 수 없으므로 서버가 기존 값을 유지한다.
 */
export type PurchaseRequestSaveRequest = {
  action: SaveAction;
  company: string;
  prName: string;
  itemType: string;
  contractType: string;
  reqType: string;
  inOut: string;
  currency: string;
  budget: number;
  dueDate: string;
  contractStart: string;
  contractEnd: string;
  reqDate: string;
  remark: string;
  items: Pick<
    PurchaseRequestItem,
    | 'itemCode'
    | 'itemName'
    | 'spec'
    | 'reqUnit'
    | 'orderUnit'
    | 'minOrderQty'
    | 'orderConvQty'
    | 'qty'
    | 'deliveryPlace'
    | 'model'
    | 'remark'
  >[];
};

/** 등록 결과: 서버가 채번한 구매요청번호 (PR + 년월 6자리 + 월별 일련번호 4자리) */
export type PurchaseRequestSaveResponse = { prNo: string };

/**
 * 구매요청 팝업을 여는 대상 (store.ts의 popup). undefined면 팝업이 닫혀 있다.
 * [구별된 유니온] mode 값으로 어느 쪽인지 구별한다 (features/auth/types.ts 참고)
 */
export type PurchaseRequestPopupTarget = { mode: 'detail'; prNo: string } | { mode: 'new'; company: string };
