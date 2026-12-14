/**
 * 구매요청 화면용 타입 (TypeScript 타입 문법은 features/auth/types.ts 참고)
 *
 * 서버와 주고받는 타입은 백엔드 명세에서 자동 생성된 shared/api/generated/model 을 그대로 쓴다.
 *   PurchaseRequest               GET /purchase-requests 목록의 한 행
 *   PurchaseRequestDetailResponse GET /purchase-requests/:prNo 상세 (+ 첨부파일 ID attachId, 파일 목록 Attachment[])
 *   PurchaseRequestItem           GET /purchase-requests/:prNo/items 품목의 한 행
 *   PurchaseRequestSaveRequest    POST /purchase-requests 등록, PUT /purchase-requests/:prNo 수정 요청 본문
 *                                 (품목 SaveItem[], 저장 구분 action: PurchaseRequestSaveRequestAction)
 *   PurchaseRequestSaveResponse   등록·수정 결과 { prNo }
 * 필드 설명은 생성 파일의 주석(= 백엔드 @Schema 설명)에 있다. 에디터에서 타입에 마우스를 올리면 보인다.
 */
import type { PurchaseRequestItem } from '../../../shared/api/generated/model';

/**
 * 등록 팝업의 품목 그리드 한 행. 요청수량은 사용자가 입력하기 전까지 비어 있으므로 null을 허용한다.
 * [Omit<타입, 키>] 지정한 필드를 뺀 타입. 뺀 뒤 & 로 qty를 다른 타입으로 다시 붙인다.
 */
export type PurchaseRequestItemRow = Omit<PurchaseRequestItem, 'qty'> & { qty: number | null };

/**
 * 구매요청 팝업을 여는 대상 (store.ts의 popup). undefined면 팝업이 닫혀 있다.
 * [구별된 유니온] mode 값으로 어느 쪽인지 구별한다 (features/auth/types.ts 참고)
 */
export type PurchaseRequestPopupTarget = { mode: 'detail'; prNo: string } | { mode: 'new'; company: string };
