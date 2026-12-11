/**
 * 인증 API 목(Mock) 핸들러 (MSW)
 *
 * [MSW 핸들러 작성법]
 * - http.메서드(경로, 처리함수): 해당 요청을 가로채서 처리함수의 반환값을 응답으로 돌려준다.
 *     http.get / http.post / http.put / http.delete ...
 * - 처리함수 인자: { request, params }
 *     request.json()  → 요청 본문 / request.headers.get('...') → 헤더
 *     params.id       → 경로 변수 (예: `${API}/purchases/:id`)
 * - 응답: HttpResponse.json(데이터, { status })   오류 형식은 { message } (CLAUDE.md)
 * - delay(ms): 실제 서버처럼 응답 지연을 흉내 (로딩 표시 확인용)
 * - 실제 백엔드가 생기면 같은 경로·응답 형식으로 구현되므로 화면 코드는 바꿀 필요가 없다.
 *
 * [구글 OTP 2차 인증] (흐름은 features/auth/types.ts 상단 참고)
 * - OTP 사용자는 비밀번호가 맞아도 바로 로그인시키지 않고, 5분짜리 임시 otpToken만 준다.
 * - otpToken 하나로 최대 5번까지 틀릴 수 있다. 초과하거나 5분이 지나면 410 → 화면은 처음(아이디·비밀번호)으로.
 * - 같은 6자리 코드를 두 번 쓸 수 없다(재사용 방지, mocks/lib/totp.ts).
 * - "30일간 생략"을 선택하면 신뢰 기기 토큰을 발급. 다음 로그인 때 그 토큰이 유효하면 OTP를 묻지 않는다.
 */
import { delay, http, HttpResponse } from 'msw';
import { mockUsers, toAuthUser, type MockUser } from '../data/users';
import { loadOtpDb, saveOtpDb } from '../data/otp';
import { findClockDrift, generateSecret, otpauthUrl, verifyTotp } from '../lib/totp';
import type { AuthSuccess } from '../../features/auth/types';
import type { LoginRequest, LoginResponse, OtpVerifyRequest } from '../../shared/api/generated/model';

const API = import.meta.env.VITE_API_BASE_URL;
const TOKEN_PREFIX = 'mock-token.';
const OTP_ISSUER = 'EC-PRO';
const OTP_SESSION_MS = 5 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const TRUSTED_DEVICE_MS = 30 * 24 * 60 * 60 * 1000;

// 목 전용 가짜 토큰 (실제 서버는 JWT 등을 발급). btoa/atob: 문자열 Base64 인코딩/디코딩
const issueToken = (userId: string) => TOKEN_PREFIX + btoa(userId);

const success = (user: MockUser, trustedDeviceToken?: string): AuthSuccess => ({
  status: 'OK',
  accessToken: issueToken(user.userId),
  user: toAuthUser(user),
  trustedDeviceToken,
});

/** 진행 중인 OTP 인증 (otpToken → 상태). 미등록 사용자는 등록 대기 중인 비밀키(pendingSecret)를 함께 보관 */
const otpSessions = new Map<string, { userId: string; pendingSecret?: string; expiresAt: number; attempts: number }>();

/** Authorization 헤더의 토큰으로 사용자를 찾는다. 다른 핸들러에서도 로그인 사용자 확인용으로 사용 */
export function findUserByToken(authorization: string | null) {
  const token = authorization?.replace(/^Bearer\s+/i, '');
  if (!token?.startsWith(TOKEN_PREFIX)) return undefined;
  try {
    const userId = atob(token.slice(TOKEN_PREFIX.length));
    return mockUsers.find((u) => u.userId === userId);
  } catch {
    return undefined;
  }
}

export const authHandlers = [
  // http.post<경로변수 타입, 요청본문 타입>: never = 경로 변수 없음
  http.post<never, LoginRequest>(`${API}/auth/login`, async ({ request }) => {
    await delay(300);
    const { userId, password, trustedDeviceToken } = await request.json();
    const user = mockUsers.find((u) => u.userId === userId && u.password === password);
    if (!user) {
      return HttpResponse.json({ message: '아이디 또는 비밀번호가 올바르지 않습니다.' }, { status: 401 });
    }
    if (!user.otpEnabled) return HttpResponse.json<LoginResponse>(success(user));

    const db = loadOtpDb();
    const trusted = trustedDeviceToken ? db.trustedDevices[trustedDeviceToken] : undefined;
    if (trusted && trusted.userId === user.userId && trusted.expiresAt > Date.now()) {
      return HttpResponse.json<LoginResponse>(success(user));
    }

    const registered = db.secrets[user.userId];
    const otpToken = crypto.randomUUID();
    // 미등록 사용자: 등록이 끝날 때까지 같은 비밀키(=같은 QR)를 계속 보여 준다 (mocks/data/otp.ts 참고)
    let pendingSecret: string | undefined;
    if (!registered) {
      pendingSecret = db.pendingSecrets[user.userId] ?? generateSecret();
      db.pendingSecrets[user.userId] = pendingSecret;
      saveOtpDb(db);
    }
    otpSessions.set(otpToken, {
      userId: user.userId,
      pendingSecret,
      expiresAt: Date.now() + OTP_SESSION_MS,
      attempts: 0,
    });

    if (pendingSecret) {
      return HttpResponse.json<LoginResponse>({
        status: 'OTP_SETUP_REQUIRED',
        otpToken,
        setup: { secret: pendingSecret, otpauthUrl: otpauthUrl(OTP_ISSUER, user.userId, pendingSecret) },
      });
    }
    return HttpResponse.json<LoginResponse>({ status: 'OTP_REQUIRED', otpToken });
  }),

  http.post<never, OtpVerifyRequest>(`${API}/auth/otp/verify`, async ({ request }) => {
    await delay(300);
    const { otpToken, code, rememberDevice } = await request.json();
    const session = otpSessions.get(otpToken);
    if (!session || session.expiresAt < Date.now()) {
      otpSessions.delete(otpToken);
      // 410 Gone: 이 인증 절차는 더 이상 유효하지 않음 → 화면은 처음부터 다시 로그인
      return HttpResponse.json({ message: '인증 시간이 만료되었습니다. 다시 로그인하세요.' }, { status: 410 });
    }
    const user = mockUsers.find((u) => u.userId === session.userId)!;
    const db = loadOtpDb();
    const registered = db.secrets[user.userId];
    const secret = session.pendingSecret ?? registered?.secret;
    const step = secret ? await verifyTotp(secret, code, registered?.lastStep) : null;

    if (step === null) {
      session.attempts += 1;
      const left = OTP_MAX_ATTEMPTS - session.attempts;
      if (left <= 0) {
        otpSessions.delete(otpToken);
        return HttpResponse.json({ message: '인증번호를 5회 잘못 입력했습니다. 다시 로그인하세요.' }, { status: 410 });
      }
      // 비밀키는 맞는데 시계만 어긋난 경우(±10분 안에서 일치)는 원인을 알려 준다
      const drift = secret ? await findClockDrift(secret, code) : null;
      if (drift !== null) {
        const dir = drift > 0 ? '빠릅니다' : '느립니다';
        return HttpResponse.json(
          {
            message: `휴대폰 시각이 서버보다 약 ${Math.abs(drift)}초 ${dir}. 휴대폰과 PC의 시간을 자동 동기화로 맞춘 뒤 다시 입력하세요. (남은 횟수 ${left}회)`,
          },
          { status: 401 },
        );
      }
      return HttpResponse.json({ message: `인증번호가 올바르지 않습니다. (남은 횟수 ${left}회)` }, { status: 401 });
    }

    otpSessions.delete(otpToken);
    // 등록 중이었다면 이때 비밀키를 정식 등록 (앱에 제대로 추가됐는지 코드로 확인된 뒤에 등록)
    db.secrets[user.userId] = { secret: secret!, lastStep: step };
    delete db.pendingSecrets[user.userId];
    let trustedDeviceToken: string | undefined;
    if (rememberDevice) {
      trustedDeviceToken = crypto.randomUUID();
      db.trustedDevices[trustedDeviceToken] = { userId: user.userId, expiresAt: Date.now() + TRUSTED_DEVICE_MS };
    }
    saveOtpDb(db);
    return HttpResponse.json<AuthSuccess>(success(user, trustedDeviceToken));
  }),

  // 토큰으로 현재 사용자 조회 (Authorization 헤더는 client.ts의 요청 인터셉터가 붙여줌)
  http.get(`${API}/auth/me`, ({ request }) => {
    const user = findUserByToken(request.headers.get('Authorization'));
    if (!user) return HttpResponse.json({ message: '인증이 만료되었습니다.' }, { status: 401 });
    return HttpResponse.json(toAuthUser(user));
  }),

  // 204 No Content: 성공했지만 응답 본문 없음
  http.post(`${API}/auth/logout`, () => new HttpResponse(null, { status: 204 })),
];
