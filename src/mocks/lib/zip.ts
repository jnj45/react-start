/**
 * 압축하지 않는(stored) zip 파일 만들기 — 목 전체 다운로드(GET /attachments/:id/download) 전용.
 * 실제 압축은 백엔드(ZipOutputStream)가 한다. 목은 zip 형식만 맞춰 여러 파일을 하나로 묶는다.
 * 형식: [로컬 헤더 + 내용] × 파일 수 → [중앙 디렉터리] × 파일 수 → [끝 레코드]. 파일명은 UTF-8 (플래그 0x0800)
 */

/** CRC-32 표 (zip이 내용 검사에 쓰는 값) */
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(data: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of data) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

export async function createZip(files: { name: string; content: Blob }[]): Promise<Blob> {
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const name = encoder.encode(file.name);
    const data = new Uint8Array(await file.content.arrayBuffer());
    const crc = crc32(data);

    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true); // 로컬 헤더 시그니처
    local.setUint16(4, 20, true); // 필요한 버전
    local.setUint16(6, 0x0800, true); // UTF-8 파일명
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true); // 압축 크기 (= 원래 크기)
    local.setUint32(22, data.length, true);
    local.setUint16(26, name.length, true);
    parts.push(new Uint8Array(local.buffer), name, data);

    const dir = new DataView(new ArrayBuffer(46));
    dir.setUint32(0, 0x02014b50, true); // 중앙 디렉터리 시그니처
    dir.setUint16(4, 20, true);
    dir.setUint16(6, 20, true);
    dir.setUint16(8, 0x0800, true);
    dir.setUint32(16, crc, true);
    dir.setUint32(20, data.length, true);
    dir.setUint32(24, data.length, true);
    dir.setUint16(28, name.length, true);
    dir.setUint32(42, offset, true); // 로컬 헤더 위치
    central.push(new Uint8Array(dir.buffer), name);

    offset += 30 + name.length + data.length;
  }

  const centralSize = central.reduce((sum, p) => sum + p.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); // 끝 레코드 시그니처
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true); // 중앙 디렉터리 시작 위치

  return new Blob(
    [...parts, ...central, new Uint8Array(end.buffer)].map((p) => p.slice()),
    {
      type: 'application/zip',
    },
  );
}
