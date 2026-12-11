/**
 * react-start API v1 — orval 자동 생성. 직접 수정하지 말고 pnpm api:gen 으로 다시 생성
 */

export interface OtpSetup {
  /** QR 코드로 보여 줄 otpauth:// URL */
  otpauthUrl: string;
  /** QR 스캔이 안 될 때 OTP 앱에 직접 입력할 키 */
  secret: string;
}
