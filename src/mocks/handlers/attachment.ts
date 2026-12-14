/**
 * 첨부파일 API 목 핸들러 (백엔드 common/file/AttachmentService와 같은 규칙. MSW 작성법은 handlers/auth.ts 상단 참고)
 * - GET    /attachments/:attachId                             사용 중인 파일 목록 (없는 ID면 [])
 * - POST   /attachments?attachId=   (multipart: files)        업로드 (attachId 없으면 새 UUID) → { attachId, attachments }
 * - DELETE /attachments/:attachId?attachSeqs=1&attachSeqs=2   삭제 (useYn = N) → 남은 목록
 * - GET    /attachments/:attachId/download?attachSeq=1        다운로드 (attachSeq 없으면 전체 zip)
 *
 * 업로드 검사: 파일 없음, 빈 파일, 금지 확장자, 파일 1개 최대 용량, ID 전체 최대 용량(사용 중 + 이번), 순번 99 초과 → 400
 *   용량 한도는 화면과 같은 .env 값(VITE_ATTACH_*)을 쓴다 (실제 서버는 application.yml app.attachment)
 */
import { delay, http, HttpResponse } from 'msw';
import { attachments, findAttachments, type MockAttachment } from '../data/attachments';
import { createZip } from '../lib/zip';
import { findUserByToken } from './auth';
import { formatFileSize, parseFileSize } from '../../shared/utils/text';

const API = import.meta.env.VITE_API_BASE_URL;
const MAX_FILE_SIZE = parseFileSize(import.meta.env.VITE_ATTACH_MAX_FILE_SIZE);
const MAX_TOTAL_SIZE = parseFileSize(import.meta.env.VITE_ATTACH_MAX_TOTAL_SIZE);
const BLOCKED_EXTENSIONS = ['exe', 'com', 'bat', 'cmd', 'sh', 'ps1', 'vbs', 'msi', 'dll', 'jar', 'jsp', 'php', 'py'];
const ATTACH_SEQ_MAX = 99;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const error = (status: number, message: string) => HttpResponse.json({ message }, { status });
const extensionOf = (name: string) => (name.includes('.') ? name.slice(name.lastIndexOf('.') + 1).toLowerCase() : '');

/** 구매요청 저장 때 보낸 첨부파일 ID가 업로드된 적 있는지 (handlers/purchase.ts에서 사용) */
export const hasAttachId = (attachId: string) => attachments.some((a) => a.attachId === attachId);

/** 업로드 파일 검사. 문제가 있으면 문구 */
function validateUpload(files: File[], current: MockAttachment[]) {
  if (files.length === 0) return '업로드할 파일을 선택하세요.';
  for (const f of files) {
    const ext = extensionOf(f.name);
    if (BLOCKED_EXTENSIONS.includes(ext)) return `'${f.name}' : ${ext} 파일은 올릴 수 없습니다.`;
    if (f.size === 0) return `'${f.name}' 은(는) 빈 파일이라 올릴 수 없습니다.`;
    if (f.size > MAX_FILE_SIZE) return `'${f.name}' 파일이 최대 용량(${formatFileSize(MAX_FILE_SIZE)})을 초과했습니다.`;
  }
  const used = current.filter((a) => a.useYn === 'Y').reduce((sum, a) => sum + a.fileSize, 0);
  const added = files.reduce((sum, f) => sum + f.size, 0);
  if (used + added > MAX_TOTAL_SIZE) {
    return `첨부파일 전체 용량이 최대 용량(${formatFileSize(MAX_TOTAL_SIZE)})을 초과했습니다.`;
  }
  if (current.length + files.length > ATTACH_SEQ_MAX) {
    return `첨부파일은 최대 ${ATTACH_SEQ_MAX}개까지 올릴 수 있습니다. (삭제한 파일 포함)`;
  }
  return undefined;
}

export const attachmentHandlers = [
  http.get<{ attachId: string }>(`${API}/attachments/:attachId`, async ({ params }) => {
    await delay(150);
    if (!UUID_PATTERN.test(params.attachId)) return error(400, '첨부파일 ID 형식이 올바르지 않습니다.');
    return HttpResponse.json(findAttachments(params.attachId));
  }),

  http.post(`${API}/attachments`, async ({ request }) => {
    await delay(500);
    const user = findUserByToken(request.headers.get('Authorization'));
    if (!user) return error(401, '인증이 만료되었습니다.');

    const attachIdParam = new URL(request.url).searchParams.get('attachId')?.trim() ?? '';
    // [MSW] multipart 본문은 request.formData()로 읽는다. getAll: 같은 이름(files)의 항목을 모두
    const form = await request.formData();
    const files = form.getAll('files').filter((v): v is File => v instanceof File);

    let attachId = attachIdParam;
    let current: MockAttachment[] = [];
    if (attachId) {
      if (!UUID_PATTERN.test(attachId)) return error(400, '첨부파일 ID 형식이 올바르지 않습니다.');
      current = attachments.filter((a) => a.attachId === attachId);
      if (current.length === 0) return error(404, '첨부파일을 찾을 수 없습니다.');
    } else {
      attachId = crypto.randomUUID();
    }
    const message = validateUpload(files, current);
    if (message) return error(400, message);

    let seq = current.reduce((max, a) => Math.max(max, a.attachSeq), 0);
    for (const f of files) {
      attachments.push({ attachId, attachSeq: ++seq, orgFileName: f.name, fileSize: f.size, useYn: 'Y', content: f });
    }
    return HttpResponse.json({ attachId, attachments: findAttachments(attachId) });
  }),

  http.delete<{ attachId: string }>(`${API}/attachments/:attachId`, async ({ request, params }) => {
    await delay(200);
    const user = findUserByToken(request.headers.get('Authorization'));
    if (!user) return error(401, '인증이 만료되었습니다.');
    if (!UUID_PATTERN.test(params.attachId)) return error(400, '첨부파일 ID 형식이 올바르지 않습니다.');

    const seqs = new URL(request.url).searchParams.getAll('attachSeqs').map(Number);
    if (seqs.length === 0) return error(400, '삭제할 첨부파일을 선택하세요.');
    const current = attachments.filter((a) => a.attachId === params.attachId);
    if (current.length === 0) return error(404, '첨부파일을 찾을 수 없습니다.');
    const targets = seqs.map((seq) => current.find((a) => a.attachSeq === seq && a.useYn === 'Y'));
    const missing = targets.findIndex((t) => !t);
    if (missing >= 0) return error(404, `삭제할 첨부파일을 찾을 수 없습니다. (순번 ${seqs[missing]})`);
    targets.forEach((t) => (t!.useYn = 'N'));
    return HttpResponse.json(findAttachments(params.attachId));
  }),

  http.get<{ attachId: string }>(`${API}/attachments/:attachId/download`, async ({ request, params }) => {
    await delay(200);
    const seqParam = new URL(request.url).searchParams.get('attachSeq');
    const files = attachments.filter((a) => a.attachId === params.attachId && a.useYn === 'Y');
    const notStored = (a: MockAttachment) =>
      error(404, `'${a.orgFileName}' 파일을 찾을 수 없습니다. 관리자에게 문의하세요.`);

    if (seqParam) {
      const file = files.find((a) => a.attachSeq === Number(seqParam));
      if (!file) return error(404, '첨부파일을 찾을 수 없습니다.');
      if (!file.content) return notStored(file);
      return new HttpResponse(file.content, { headers: { 'Content-Type': 'application/octet-stream' } });
    }
    if (files.length === 0) return error(404, '다운로드할 첨부파일이 없습니다.');
    const missing = files.find((a) => !a.content);
    if (missing) return notStored(missing);
    const zip = await createZip(files.map((a) => ({ name: a.orgFileName, content: a.content! })));
    return new HttpResponse(zip, { headers: { 'Content-Type': 'application/octet-stream' } });
  }),
];
