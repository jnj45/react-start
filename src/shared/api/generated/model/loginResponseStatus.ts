/**
 * react-start API v1 — orval 자동 생성. 직접 수정하지 말고 pnpm api:gen 으로 다시 생성
 */

/**
 * OK: 로그인 완료 / OTP_REQUIRED: OTP 입력 필요 / OTP_SETUP_REQUIRED: OTP 앱 등록 후 입력
 */
export type LoginResponseStatus = 'OK' | 'OTP_REQUIRED' | 'OTP_SETUP_REQUIRED';
