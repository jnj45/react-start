/**
 * react-start API v1 — orval 자동 생성. 직접 수정하지 말고 pnpm api:gen 으로 다시 생성
 */
import type { Attachment } from './attachment';

/**
 * 첨부파일 업로드 결과
 */
export interface AttachmentUploadResponse {
  /** 첨부파일 ID (신규 업로드면 새로 매긴 값) */
  attachId: string;
  /** 사용 중인 첨부파일 전체 목록 (순번 순) */
  attachments: Attachment[];
}
