/**
 * 인증 관련 API 데이터 타입 (서버와 주고받는 JSON의 모양)
 *
 * [TypeScript 문법]
 * - type 이름 = { 필드: 타입 }: 객체의 모양을 정의. 잘못된 필드 접근이나 오타를 컴파일 단계에서 잡아준다.
 * - 'ADMIN' | 'USER': 유니온 타입. 이 두 문자열 중 하나만 허용한다.
 * - 타입은 실행 코드가 아니므로 빌드 결과물에는 남지 않는다.
 * - [구별된 유니온] 여러 객체 타입을 |로 묶고 공통 필드(status)의 값으로 구별한다.
 *     if (res.status === 'OK') { res.accessToken ... }  ← 이 블록 안에서는 TS가 AuthSuccess로 좁혀 준다.
 *
 * [로그인 흐름 — 구글 OTP 2차 인증]
 *   POST /auth/login (아이디·비밀번호)
 *     → status 'OK'                  : 로그인 완료 (OTP 미사용자, 또는 신뢰 기기)
 *     → status 'OTP_REQUIRED'        : OTP 6자리 입력 필요
 *     → status 'OTP_SETUP_REQUIRED'  : OTP 미등록 → QR 코드로 앱 등록 후 6자리 입력
 *   POST /auth/otp/verify (otpToken·6자리) → 'OK' 로그인 완료
 */
export type UserRole = 'ADMIN' | 'USER';

export type AuthUser = {
  userId: string;
  userName: string;
  role: UserRole;
  deptName: string;
};

/** POST /auth/login 요청 본문 */
export type LoginRequest = {
  userId: string;
  password: string;
  /** 이 브라우저가 "30일간 OTP 생략"으로 등록돼 있으면 그 토큰 (서버가 유효하면 OTP 생략) */
  trustedDeviceToken?: string;
};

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
  | {
      status: 'OTP_SETUP_REQUIRED';
      otpToken: string;
      /** QR 코드 내용(otpauthUrl)과, QR 스캔이 안 될 때 앱에 직접 입력할 키(secret) */
      setup: { otpauthUrl: string; secret: string };
    };

/** POST /auth/login 응답 */
export type LoginResponse = AuthSuccess | OtpChallenge;

/** POST /auth/otp/verify 요청 본문 */
export type OtpVerifyRequest = {
  otpToken: string;
  code: string;
  rememberDevice: boolean;
};
