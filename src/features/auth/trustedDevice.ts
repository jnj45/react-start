/**
 * "이 브라우저에서 30일간 OTP 인증 생략" 토큰 보관 (브라우저 localStorage, 사용자별)
 *
 * 토큰 자체는 서버가 발급·검증한다. 화면은 받은 토큰을 보관했다가 다음 로그인 요청에 함께 보낼 뿐이다.
 * 만료·폐기 여부는 서버가 판단하며, 서버가 OTP를 다시 요구하면 보관한 토큰을 지운다 (LoginPage.tsx).
 * 저장소 접근은 시크릿 모드 등에서 실패할 수 있어 try/catch로 감싼다 (LoginPage.tsx의 아이디 저장과 동일).
 */
const keyOf = (userId: string) => `trustedDevice:${userId}`;

export function readTrustedDevice(userId: string): string | undefined {
  try {
    return localStorage.getItem(keyOf(userId)) ?? undefined;
  } catch {
    return undefined;
  }
}

export function writeTrustedDevice(userId: string, token: string | undefined) {
  try {
    if (token) localStorage.setItem(keyOf(userId), token);
    else localStorage.removeItem(keyOf(userId));
  } catch {
    // 저장소 사용 불가 → 다음 로그인에서 OTP를 다시 묻게 될 뿐이므로 무시
  }
}
