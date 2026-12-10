/**
 * TOTP(시간 기반 일회용 비밀번호, RFC 6238) — Google Authenticator가 쓰는 방식 (MSW 목 서버 전용)
 *
 * 원리: 서버와 OTP 앱이 같은 "비밀키"를 나눠 갖고, 현재 시각을 30초 단위로 나눈 값(step)을
 *   HMAC-SHA1로 계산해 6자리 숫자를 만든다. 둘이 같은 숫자를 만들면 인증 성공.
 * 비밀키는 Base32 문자열(A~Z, 2~7)로 주고받는다 (QR 코드·수동 입력용).
 *
 * ※ 실제 운영에서는 이 계산을 반드시 "백엔드"에서 한다. 화면(브라우저) 코드에는 비밀키 검증 로직을 두지 않는다.
 *   여기 있는 것은 백엔드가 생기기 전까지 MSW가 서버 흉내를 내기 위한 코드다.
 */
const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const PERIOD_SEC = 30;
const DIGITS = 6;

function base32Encode(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of bytes) {
    value = ((value << 8) | byte) & 0xffff;
    bits += 8;
    while (bits >= 5) {
      out += BASE32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += BASE32[(value << (5 - bits)) & 31];
  return out;
}

function base32Decode(text: string): Uint8Array<ArrayBuffer> {
  const clean = text.toUpperCase().replace(/[^A-Z2-7]/g, '');
  const out: number[] = [];
  let bits = 0;
  let value = 0;
  for (const ch of clean) {
    value = ((value << 5) | BASE32.indexOf(ch)) & 0xffff;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

/** 새 비밀키 (20바이트 = 160비트, Base32 32자) */
export function generateSecret(): string {
  return base32Encode(crypto.getRandomValues(new Uint8Array(20)));
}

/** OTP 앱 등록용 URI. 이 문자열을 QR 코드로 보여 주면 앱이 스캔해서 계정을 추가한다 */
export function otpauthUrl(issuer: string, account: string, secret: string): string {
  const label = encodeURIComponent(`${issuer}:${account}`);
  const params = new URLSearchParams({
    secret,
    issuer,
    algorithm: 'SHA1',
    digits: String(DIGITS),
    period: String(PERIOD_SEC),
  });
  return `otpauth://totp/${label}?${params}`;
}

const currentStep = () => Math.floor(Date.now() / 1000 / PERIOD_SEC);

/** 특정 step의 6자리 코드 계산 */
async function codeAt(secret: string, step: number): Promise<string> {
  // step을 8바이트 big-endian 숫자로 (Web Crypto HMAC 입력)
  const counter = new Uint8Array(8);
  new DataView(counter.buffer).setBigUint64(0, BigInt(step));
  const key = await crypto.subtle.importKey('raw', base32Decode(secret), { name: 'HMAC', hash: 'SHA-1' }, false, [
    'sign',
  ]);
  const hmac = new Uint8Array(await crypto.subtle.sign('HMAC', key, counter));
  // dynamic truncation (RFC 4226): 마지막 바이트 하위 4비트가 가리키는 위치에서 4바이트를 꺼낸다
  const offset = hmac[hmac.length - 1] & 0x0f;
  const bin = ((hmac[offset] & 0x7f) << 24) | (hmac[offset + 1] << 16) | (hmac[offset + 2] << 8) | hmac[offset + 3];
  return String(bin % 10 ** DIGITS).padStart(DIGITS, '0');
}

/**
 * 진단용: 허용 범위(±30초) 밖이지만 ±maxSteps(기본 20 = ±10분) 안에서 일치하는 step이 있는지 찾는다.
 * 찾으면 "휴대폰 시각 - 서버 시각"(초, 대략)을 돌려준다 → 비밀키는 맞고 시계만 틀린 경우를 알려 줄 수 있다.
 * 로그인은 허용하지 않는다(안내 문구용).
 */
export async function findClockDrift(secret: string, code: string, maxSteps = 20): Promise<number | null> {
  const now = currentStep();
  for (let d = 2; d <= maxSteps; d++) {
    if ((await codeAt(secret, now + d)) === code) return d * PERIOD_SEC;
    if ((await codeAt(secret, now - d)) === code) return -d * PERIOD_SEC;
  }
  return null;
}

/**
 * 코드 검증. 휴대폰과 서버의 시계 차이를 고려해 앞뒤 1 step(±30초)까지 허용한다.
 * 성공하면 사용한 step을, 실패하면 null을 돌려준다.
 * lastUsedStep 이하의 step은 거부 → 이미 사용한 코드를 다시 쓰는 것(재사용 공격) 방지
 */
export async function verifyTotp(secret: string, code: string, lastUsedStep = -1): Promise<number | null> {
  const now = currentStep();
  for (const step of [now - 1, now, now + 1]) {
    if (step > lastUsedStep && (await codeAt(secret, step)) === code) return step;
  }
  return null;
}
