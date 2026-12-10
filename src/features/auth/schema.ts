/**
 * 로그인 폼 검증 스키마 (Zod)
 *
 * [Zod 핵심]
 * - z.object({...})로 데이터의 "모양과 규칙"을 정의하면, 그 하나로
 *   1) 런타임 검증(사용자 입력이 규칙에 맞는지)과 2) TypeScript 타입 생성(z.infer)을 동시에 해결한다.
 * - 규칙은 체이닝으로 이어 붙인다: z.string().trim().min(1, '오류 메시지')
 *   trim(): 앞뒤 공백 제거 후 검사 / min(1): 최소 1글자 = 필수 입력
 * - 같은 스키마를 폼(RHF)과 그리드 셀 검증에 공유하는 것이 프로젝트 규칙이다 (CLAUDE.md).
 */
import { z } from 'zod';

export const LoginSchema = z.object({
  userId: z.string().trim().min(1, '아이디를 입력하세요.'),
  password: z.string().min(1, '비밀번호를 입력하세요.'),
  rememberId: z.boolean(),
});

// z.infer: 스키마로부터 TS 타입을 자동 생성
// → { userId: string; password: string; rememberId: boolean }
// 스키마를 고치면 타입도 자동으로 따라 바뀌므로 타입을 따로 손으로 쓰지 않는다.
export type LoginForm = z.infer<typeof LoginSchema>;

/** OTP 2차 인증 폼. regex: 정규식에 맞는지 검사 (^\d{6}$ = 숫자 정확히 6자리) */
export const OtpSchema = z.object({
  code: z.string().regex(/^\d{6}$/, '인증번호 6자리를 입력하세요.'),
  rememberDevice: z.boolean(),
});

export type OtpForm = z.infer<typeof OtpSchema>;
