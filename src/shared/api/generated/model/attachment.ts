/**
 * react-start API v1 — orval 자동 생성. 직접 수정하지 말고 pnpm api:gen 으로 다시 생성
 */

export interface Attachment {
  /** 첨부파일 ID */
  attachId: string;
  /** 첨부파일 순번 (1~99). 다운로드·삭제 때 파일을 가리키는 값 */
  attachSeq: number;
  /** 원 파일명 (사용자가 올린 파일명) */
  orgFileName: string;
  /** 파일 크기 (byte) */
  fileSize: number;
}
