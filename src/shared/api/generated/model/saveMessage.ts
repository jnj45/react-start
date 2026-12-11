/**
 * react-start API v1 — orval 자동 생성. 직접 수정하지 말고 pnpm api:gen 으로 다시 생성
 */
import type { SaveMessageUseYn } from './saveMessageUseYn';

/**
 * 저장할 메시지 한 행. messageId가 없으면 등록, 있으면 수정
 */
export interface SaveMessage {
  /** 메시지 ID. 신규 행은 비우고(null), 수정 행은 목록 조회의 messageId */
  messageId?: number;
  /**
   * 메시지 코드 (영문 대문자 3자리 + 숫자 4자리)
   * @pattern ^[A-Z]{3}[0-9]{4}$
   */
  messageCode: string;
  /** 메시지 언어 (공통코드 LANGUAGE) */
  messageLang: string;
  /**
   * 메시지 내용. {0}, {1} ... 자리 표시 가능
   * @maxLength 255
   */
  messageContent: string;
  /** 사용여부 */
  useYn: SaveMessageUseYn;
}
