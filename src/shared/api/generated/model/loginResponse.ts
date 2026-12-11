/**
 * react-start API v1 — orval 자동 생성. 직접 수정하지 말고 pnpm api:gen 으로 다시 생성
 */
import type { AuthUser } from './authUser';
import type { LoginResponseStatus } from './loginResponseStatus';
import type { OtpSetup } from './otpSetup';

/**
 * 로그인 결과. status에 따라 채워지는 필드가 다르고, 값이 없는 필드는 JSON에서 빠진다
 */
export interface LoginResponse {
  /** OK: 로그인 완료 / OTP_REQUIRED: OTP 입력 필요 / OTP_SETUP_REQUIRED: OTP 앱 등록 후 입력 */
  status: LoginResponseStatus;
  /** [OK] JWT 액세스 토큰 (8시간). 이후 요청 헤더에 Authorization: Bearer <토큰> */
  accessToken?: string;
  /** [OK] 로그인 사용자 */
  user?: AuthUser;
  /** [OK] 신뢰 기기 토큰 (OTP 인증 때 rememberDevice=true였으면). 다음 로그인 요청에 보낸다 */
  trustedDeviceToken?: string;
  /** [OTP_REQUIRED, OTP_SETUP_REQUIRED] OTP 단계 임시 토큰. POST /auth/otp/verify 에 보낸다 (5분 유효) */
  otpToken?: string;
  /** [OTP_SETUP_REQUIRED] OTP 앱 등록 정보 */
  setup?: OtpSetup;
}
