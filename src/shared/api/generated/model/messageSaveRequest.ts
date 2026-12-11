/**
 * react-start API v1 — orval 자동 생성. 직접 수정하지 말고 pnpm api:gen 으로 다시 생성
 */
import type { SaveMessage } from './saveMessage';

/**
 * 메시지 저장 요청 (그리드의 신규·수정 행 목록). messageId가 없으면 등록, 있으면 수정
 */
export interface MessageSaveRequest {
  /** 저장할 메시지 (1건 이상) */
  messages: SaveMessage[];
}
