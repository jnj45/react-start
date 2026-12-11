/**
 * react-start API v1 — orval 자동 생성. 직접 수정하지 말고 pnpm api:gen 으로 다시 생성
 */

export interface Message {
  /** 메시지 ID (DB 일련번호) */
  messageId: number;
  /** 메시지 코드 (메시지그룹 영문 대문자 3자리 + 일련번호 4자리) */
  messageCode: string;
  /** 메시지 언어 (공통코드 LANGUAGE) */
  messageLang: string;
  /** 메시지 내용. {0}, {1} ... 자리에 실행 시 값이 들어간다 */
  messageContent: string;
  /** 사용여부 Y/N (N이면 화면·서버 메시지에서 빠짐) */
  useYn: string;
  /** 생성일시 YYYY-MM-DD HH:mm:ss */
  createdAt: string;
  /** 생성자 ID */
  createdBy: string;
  /** 수정일시 YYYY-MM-DD HH:mm:ss */
  updatedAt: string;
  /** 수정자 ID */
  updatedBy: string;
}
