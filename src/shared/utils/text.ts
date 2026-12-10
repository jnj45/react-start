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

/** 파일 크기 표시: 1536 → '1.5 KB' */
export function formatFileSize(size: number): string {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}
