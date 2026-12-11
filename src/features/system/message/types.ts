/**
 * 메시지관리 화면용 타입 (TypeScript 타입 문법은 features/auth/types.ts 참고)
 *
 * 서버와 주고받는 타입은 백엔드 명세에서 자동 생성된 shared/api/generated/model 을 그대로 쓴다.
 *   Message               GET /messages 목록의 한 행
 *   MessageSearchParams   GET /messages 검색조건 (쿼리스트링)
 *   MessageSaveRequest    POST /messages 저장 요청 본문 { messages: SaveMessage[] }
 *                         (행마다 messageId가 없으면 등록, 있으면 수정)
 *   MessageSaveResponse   저장 결과 { createdCount, updatedCount }
 */

/**
 * 메시지 그리드 한 행. 조회한 메시지와 [추가]로 만든 새 행을 함께 담는다.
 * messageId가 null이면 아직 저장하지 않은 새 행이다 (메시지 ID는 저장할 때 서버가 매김).
 */
export type MessageRow = {
  messageId: number | null;
  messageCode: string;
  messageLang: string;
  messageContent: string;
  useYn: string;
  updatedBy: string;
  updatedAt: string;
};
