/**
 * react-start API v1 — orval 자동 생성. 직접 수정하지 말고 pnpm api:gen 으로 다시 생성
 */
import type { Attachment } from './attachment';

/**
 * 구매요청 상세 + 첨부파일
 */
export interface PurchaseRequestDetailResponse {
  /** 구매요청번호 */
  prNo: string;
  /** 구매요청상태 (공통코드 PR_STATUS) */
  prStatus: string;
  /** 품목구분 (공통코드 ITEM_TYPE) */
  itemType: string;
  /** 요청구분 (공통코드 REQ_TYPE) */
  reqType: string;
  /** 구매요청명 */
  prName: string;
  /** 납품기한 YYYY-MM-DD */
  dueDate: string;
  /** 계약 시작일 YYYY-MM-DD (단가계약만, 없으면 '') */
  contractStart: string;
  /** 계약 종료일 YYYY-MM-DD (단가계약만, 없으면 '') */
  contractEnd: string;
  /** 내/외자 (공통코드 IN_OUT) */
  inOut: string;
  /** 요청부서명 */
  reqDept: string;
  /** 구매요청자명 */
  requester: string;
  /** 구매요청일자 YYYY-MM-DD */
  reqDate: string;
  /** 구매담당자명 (없으면 '') */
  buyer: string;
  /** 접수일자 YYYY-MM-DD (없으면 '') */
  receiptDate: string;
  /** 결재상태 (공통코드 APPROVAL_STATUS) */
  approvalStatus: string;
  /** 구매요청자 아이디. 작성중 건은 이 사용자만 수정할 수 있다 */
  requesterId: string;
  /** 회사 (공통코드 COMPANY) */
  company: string;
  /** 계약유형 (공통코드 CONTRACT_TYPE) */
  contractType: string;
  /** 예산 통화 (공통코드 CURRENCY) */
  currency: string;
  /** 예산 금액 */
  budget: number;
  /** 결재번호 (상신 전이면 '') */
  approvalNo: string;
  /** 비고 */
  remark: string;
  /** 첨부파일 ID (없으면 ''). 첨부파일을 추가로 올릴 때 POST /attachments 에 보낸다 */
  attachId: string;
  /** 첨부파일 목록 */
  attachments: Attachment[];
}
