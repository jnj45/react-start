/**
 * react-start API v1 — orval 자동 생성. 직접 수정하지 말고 pnpm api:gen 으로 다시 생성
 */
import type { PurchaseRequestSaveRequestAction } from './purchaseRequestSaveRequestAction';
import type { SaveItem } from './saveItem';

/**
 * 구매요청 등록·수정 요청. 구매요청자·요청부서·구매요청일자는 서버가 로그인 정보와 오늘 날짜로 정한다
 */
export interface PurchaseRequestSaveRequest {
  /** 저장 구분: DRAFT(작성중으로 저장) / REQUEST(구매요청) */
  action: PurchaseRequestSaveRequestAction;
  /** 회사 (공통코드 COMPANY). 등록 때만 쓰이고 수정 때는 무시 */
  company: string;
  /**
   * 구매요청명
   * @maxLength 200
   */
  prName: string;
  /** 품목구분 (공통코드 ITEM_TYPE) */
  itemType: string;
  /** 계약유형 (공통코드 CONTRACT_TYPE). UNIT_PRICE(단가계약)면 계약기간 필수 */
  contractType: string;
  /** 요청구분 (공통코드 REQ_TYPE) */
  reqType: string;
  /** 내/외자 (공통코드 IN_OUT) */
  inOut: string;
  /** 예산 통화 (공통코드 CURRENCY) */
  currency: string;
  /**
   * 예산 금액 (0 이상)
   * @minimum 0
   */
  budget: number;
  /** 납품기한 YYYY-MM-DD (오늘 이후) */
  dueDate: string;
  /** 계약 시작일 YYYY-MM-DD. 단가계약이면 필수(오늘 이후), 아니면 무시 */
  contractStart?: string;
  /** 계약 종료일 YYYY-MM-DD. 단가계약이면 필수(시작일 이후), 아니면 무시 */
  contractEnd?: string;
  /** 보내도 무시한다 (서버가 오늘 날짜로 저장) */
  reqDate?: string;
  /** 비고 (1,000 Byte 이내) */
  remark?: string;
  /** 첨부파일 ID (POST /attachments 업로드 응답의 attachId). 첨부파일이 없으면 비움. 수정 때 비우면 기존 값 유지 */
  attachId?: string;
  /** 구매요청품목 (1건 이상) */
  items: SaveItem[];
}
