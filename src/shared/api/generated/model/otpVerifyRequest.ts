/**
 * react-start API v1 — orval 자동 생성. 직접 수정하지 말고 pnpm api:gen 으로 다시 생성
 */

export interface OtpVerifyRequest {
  /**
   * 로그인 1단계 응답의 otpToken
   * @minLength 1
   */
  otpToken: string;
  /**
   * OTP 앱에 표시된 6자리 인증번호
   * @minLength 1
   * @pattern \d{6}
   */
  code: string;
  /** true면 이 브라우저를 30일간 OTP 생략 기기로 등록 (응답에 trustedDeviceToken) */
  rememberDevice?: boolean;
}
