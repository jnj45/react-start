/**
 * 메시지관리 스키마 (Zod 기본 사용법은 features/auth/schema.ts 참고)
 *   1. 검색조건 — 메시지코드·메시지컨텐츠 모두 선택 입력 (부분 일치, 빈 값이면 전체)
 *   2. 그리드 한 행 — 저장할 때 새 행·수정한 행마다 검증한다
 *      규칙은 백엔드 MessageService.validate와 같게 맞춘다 (서버도 다시 검증함)
 */
import { z } from 'zod';

export const MessageSearchSchema = z.object({
  messageCode: z.string(),
  messageContent: z.string(),
});

export type MessageSearch = z.infer<typeof MessageSearchSchema>;

/** 검색조건 초기값 (화면 처음 열 때·초기화 버튼) */
export function defaultMessageSearch(): MessageSearch {
  return { messageCode: '', messageContent: '' };
}

/* ───────────────────────── 그리드 한 행 ───────────────────────── */

/** 메시지 코드 형식: 메시지그룹(영문 대문자 3자리) + 일련번호(숫자 4자리). 예) COM0001 */
export const MESSAGE_CODE_PATTERN = /^[A-Z]{3}[0-9]{4}$/;
export const MESSAGE_CONTENT_MAX = 255;

/**
 * 메시지 한 행 검증. issue.path[0]이 그리드 열 이름이 되므로 필드명을 열 이름과 같게 둔다
 * (오류가 난 셀로 커서를 옮길 때 사용 — MessageList.tsx의 onSave).
 * .trim(): 검증 전에 앞뒤 공백을 지운다 → safeParse 결과(data)도 공백이 지워진 값이라 그대로 저장 요청에 쓴다.
 */
export const MessageRowSchema = z.object({
  messageCode: z
    .string()
    .trim()
    .min(1, '메시지코드를 입력하세요.')
    .regex(MESSAGE_CODE_PATTERN, '메시지코드는 영문 대문자 3자리와 숫자 4자리로 입력하세요. (예: COM0001)'),
  messageLang: z.string().min(1, '메시지언어를 선택하세요.'),
  messageContent: z
    .string()
    .trim()
    .min(1, '메시지컨텐츠를 입력하세요.')
    .max(MESSAGE_CONTENT_MAX, `메시지컨텐츠는 ${MESSAGE_CONTENT_MAX}자 이내로 입력하세요.`),
  // z.enum: 정해진 값 중 하나만 허용. 결과 타입도 'Y' | 'N'이 되어 생성 타입(SaveMessageUseYn)과 맞는다
  useYn: z.enum(['Y', 'N'], { error: '사용여부를 선택하세요.' }),
});
