/**
 * 문자열 바이트 수 (DB 저장 기준: 한글 등 비ASCII 1자 = 3Byte, 영문·숫자 1자 = 1Byte)
 * 예) byteLength('가a1') → 5
 */
export function byteLength(text: string): number {
  // for...of는 문자열을 글자 단위로 돈다. codePointAt으로 글자 코드를 얻어 0x7f 이하면 ASCII(1Byte)
  let bytes = 0;
  for (const ch of text) bytes += ch.codePointAt(0)! <= 0x7f ? 1 : 3;
  return bytes;
}

const SIZE_UNITS = ['B', 'KB', 'MB', 'GB'];

/** 파일 크기 표시: 1536 → '1.5 KB', 20971520 → '20 MB' (소수점 한 자리, .0은 생략) */
export function formatFileSize(size: number): string {
  let value = size;
  let unit = 0;
  while (value >= 1024 && unit < SIZE_UNITS.length - 1) {
    value /= 1024;
    unit++;
  }
  // Number(...)로 바꾸면 '20.0' → 20 처럼 불필요한 .0이 빠진다
  return `${unit === 0 ? value : Number(value.toFixed(1))} ${SIZE_UNITS[unit]}`;
}

/**
 * 용량 문자열 → byte 수: '20MB' → 20971520, '512 KB' → 524288, '1000' → 1000 (단위 없으면 byte)
 * 형식이 틀리면 오류를 던진다 (.env 설정 실수를 바로 알 수 있게)
 */
export function parseFileSize(text: string): number {
  // 정규식: 숫자(소수 허용) + 공백(선택) + 단위(선택). i = 대소문자 무시
  const match = /^\s*(\d+(?:\.\d+)?)\s*(B|KB|MB|GB)?\s*$/i.exec(text ?? '');
  if (!match) throw new Error(`용량 형식이 올바르지 않습니다: '${text}' (예: 20MB)`);
  const unit = SIZE_UNITS.indexOf((match[2] ?? 'B').toUpperCase());
  return Math.round(Number(match[1]) * 1024 ** unit);
}
