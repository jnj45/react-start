/**
 * react-start API v1 — orval 자동 생성. 직접 수정하지 말고 pnpm api:gen 으로 다시 생성
 */

export interface LoginRequest {
  /**
   * 아이디
   * @minLength 1
   */
  userId: string;
  /**
   * 비밀번호
   * @minLength 1
   */
  password: string;
  /** 신뢰 기기 토큰. 이전 OTP 인증 때 "30일간 OTP 생략"으로 받은 값이 있으면 보낸다 */
  trustedDeviceToken?: string;
}
