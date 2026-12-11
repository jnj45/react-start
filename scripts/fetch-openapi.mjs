/**
 * 백엔드(react-start-be)의 OpenAPI 명세를 받아 openapi/api-docs.json 에 저장한다. 실행: pnpm api:fetch
 *
 * - 백엔드가 실행 중이어야 한다 (기본 http://localhost:8080/api/v3/api-docs, 다른 주소는 환경변수 OPENAPI_URL)
 * - 저장한 명세 파일은 커밋한다 → 백엔드 없이도 코드 생성(pnpm api:gen)·빌드가 되고, API 변경이 PR diff로 보인다
 * - springdoc은 경로·스키마 순서가 실행마다 달라질 수 있어 이름순으로 정렬해 저장한다 (불필요한 diff 방지)
 */
import { mkdir, writeFile } from 'node:fs/promises';

const url = process.env.OPENAPI_URL ?? 'http://localhost:8080/api/v3/api-docs';
const outFile = new URL('../openapi/api-docs.json', import.meta.url);

/** 객체의 키를 이름순으로 정렬한 새 객체 */
const sortKeys = (obj = {}) => Object.fromEntries(Object.entries(obj).sort(([a], [b]) => a.localeCompare(b)));

let spec;
try {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  spec = await res.json();
} catch (e) {
  console.error(
    `OpenAPI 명세를 받지 못했습니다: ${url} (${e.message})\n백엔드(../react-start-be)를 실행했는지 확인하세요: ./gradlew bootRun`,
  );
  process.exit(1);
}

spec.paths = sortKeys(spec.paths);
if (spec.components?.schemas) spec.components.schemas = sortKeys(spec.components.schemas);
// 실행 PC마다 달라지는 서버 주소는 저장하지 않는다 (생성 코드는 apiClient의 baseURL(/api)을 쓴다)
delete spec.servers;

await mkdir(new URL('.', outFile), { recursive: true });
await writeFile(outFile, JSON.stringify(spec, null, 2) + '\n');
console.log(`저장: openapi/api-docs.json (API ${Object.values(spec.paths).flatMap(Object.keys).length}개)`);
