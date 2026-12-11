/**
 * 인증 화면용 타입. 서버 요청·응답 타입(LoginRequest, LoginResponse, AuthUser 등)은
 * 백엔드 명세에서 자동 생성된 shared/api/generated/model 을 그대로 쓴다 (orval.config.ts 참고).
 *
 * [TypeScript 문법]
 * - type 이름 = { 필드: 타입 }: 객체의 모양을 정의. 잘못된 필드 접근이나 오타를 컴파일 단계에서 잡아준다.
 * - 'OK' | 'OTP_REQUIRED': 유니온 타입. 나열한 값 중 하나만 허용한다.
 * - 타입은 실행 코드가 아니므로 빌드 결과물에는 남지 않는다.
 * - [구별된 유니온] 여러 객체 타입을 |로 묶고 공통 필드(status)의 값으로 구별한다.
 *     if (res.status === 'OK') { res.accessToken ... }  ← 이 블록 안에서는 TS가 AuthSuccess로 좁혀 준다.
 *
 * [왜 생성 타입을 다시 정의하나] 생성된 LoginResponse는 status와 상관없이 모든 필드가 선택(?)이라
 *   status가 'OK'여도 accessToken이 string | undefined 로 나온다. 서버 규칙(status별로 채워지는 필드)을
 *   아래 LoginResult로 표현해 화면에서 undefined 확인 없이 쓰게 한다. 변환은 api.ts에서 한다.
 *
 * [로그인 흐름 — 구글 OTP 2차 인증]
 *   POST /auth/login (아이디·비밀번호)
 *     → status 'OK'                  : 로그인 완료 (OTP 미사용자, 또는 신뢰 기기)
 *     → status 'OTP_REQUIRED'        : OTP 6자리 입력 필요
 *     → status 'OTP_SETUP_REQUIRED'  : OTP 미등록 → QR 코드로 앱 등록 후 6자리 입력
 *   POST /auth/otp/verify (otpToken·6자리) → 'OK' 로그인 완료
 */
import type { AuthUser, OtpSetup } from '../../shared/api/generated/model';

/** 로그인 완료 응답 */
export type AuthSuccess = {
  status: 'OK';
  accessToken: string;
  user: AuthUser;
  /** OTP 인증 때 "30일간 생략"을 선택했으면 새로 발급된 신뢰 기기 토큰 */
  trustedDeviceToken?: string;
};

/** OTP 2차 인증이 필요하다는 응답. otpToken: 1차 인증(비밀번호) 통과를 증명하는 임시 토큰(5분) */
export type OtpChallenge =
  | { status: 'OTP_REQUIRED'; otpToken: string }
  /** setup: QR 코드 내용(otpauthUrl)과, QR 스캔이 안 될 때 앱에 직접 입력할 키(secret) */
  | { status: 'OTP_SETUP_REQUIRED'; otpToken: string; setup: OtpSetup };

/** POST /auth/login 응답을 status별로 구별한 타입 */
export type LoginResult = AuthSuccess | OtpChallenge;
