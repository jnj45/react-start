/**
 * OTP 목 "DB" (MSW 전용) — 사용자별 OTP 비밀키 등록 정보와 신뢰 기기(30일 인증 생략) 목록
 *
 * 다른 목 데이터와 달리 브라우저 localStorage에 저장한다.
 *   메모리에만 두면 새로고침할 때마다 등록이 사라져, 휴대폰 OTP 앱에 계정을 매번 다시 추가해야 하기 때문.
 * 등록을 처음부터 다시 해 보려면 개발자도구 > Application > Local Storage에서 'mockdb.otp'를 지우면 된다.
 */
const KEY = 'mockdb.otp';

type OtpDb = {
  /** userId → 등록된 비밀키, 마지막으로 사용한 step(재사용 방지) */
  secrets: Record<string, { secret: string; lastStep: number }>;
  /**
   * userId → 등록 대기 중인 비밀키 (QR로 보여 줬지만 아직 6자리 확인 전)
   * 등록이 끝날 때까지 같은 키를 계속 쓴다. 로그인할 때마다 새 키를 만들면, 앞서 스캔한 앱 항목과
   * 화면의 QR이 서로 달라져 인증번호가 계속 틀리게 된다.
   */
  pendingSecrets: Record<string, string>;
  /** 신뢰 기기 토큰 → 사용자, 만료 시각(ms) */
  trustedDevices: Record<string, { userId: string; expiresAt: number }>;
};

export function loadOtpDb(): OtpDb {
  const empty: OtpDb = { secrets: {}, pendingSecrets: {}, trustedDevices: {} };
  try {
    const raw = localStorage.getItem(KEY);
    // 이전 형식으로 저장된 값에 없는 항목은 빈 값으로 채운다
    if (raw) return { ...empty, ...(JSON.parse(raw) as Partial<OtpDb>) };
  } catch {
    // 저장소 사용 불가·손상 → 빈 DB
  }
  return empty;
}

export function saveOtpDb(db: OtpDb) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    // 저장소 사용 불가(시크릿 모드 등) → 이번 실행 동안만 유지되지 않음 (목 전용이라 무시)
  }
}
