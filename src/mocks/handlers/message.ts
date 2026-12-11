/**
 * 메시지관리 API 목 핸들러 (백엔드 system/message/MessageService와 같은 규칙. MSW 작성법은 handlers/auth.ts 상단 참고)
 * - GET  /messages?messageCode=&messageContent=   목록 (부분 일치·대소문자 무시, 코드 → 언어 순)
 * - POST /messages                                저장: messageId 없는 행은 등록, 있는 행은 수정 → { createdCount, updatedCount }
 * - POST /messages/cache/refresh                  메시지 캐시 갱신 → 204 (목은 캐시가 없어 아무것도 안 함)
 * - GET  /messages/bundle?lang=ko                 사용 중 메시지 { 코드: 내용 } (로그인 사용자 누구나)
 *
 * 권한: 번들 외에는 관리자(ADMIN)만 → 아니면 403
 * 저장 검증 (한 행이라도 틀리면 전체 저장 안 함, 문구 앞에 'N행의 '를 붙임. N = 요청 안의 순번)
 *   - 같은 메시지 ID가 두 번 → 400
 *   - 필수: 메시지 코드·언어·내용·사용여부 → 400
 *   - 코드: 영문 대문자 3자리 + 숫자 4자리, 언어: 공통코드 LANGUAGE, 내용: 255자 이내, 사용여부: Y/N → 400
 *   - 수정 행의 메시지 ID가 없음 → 404
 *   - 코드 + 언어 중복 (요청 안에서, 다른 메시지와) → 409
 */
import dayjs from 'dayjs';
import { delay, http, HttpResponse } from 'msw';
import { messages } from '../data/messages';
import { codeGroups } from '../data/codes';
import { findUserByToken } from './auth';
import type { Message, MessageSaveRequest, MessageSaveResponse, SaveMessage } from '../../shared/api/generated/model';
import type { MockUser } from '../data/users';

const API = import.meta.env.VITE_API_BASE_URL;
const CODE_PATTERN = /^[A-Z]{3}[0-9]{4}$/;
const CONTENT_MAX = 255;
const DUPLICATE = '메시지 코드와 언어가 중복되었습니다.';

const error = (status: number, message: string) => HttpResponse.json({ message }, { status });
const includes = (value: string, keyword: string) => value.toLowerCase().includes(keyword.toLowerCase());
const now = () => dayjs().format('YYYY-MM-DD HH:mm:ss');

/** 로그인·관리자 확인. 통과하면 사용자, 아니면 오류 응답 */
function requireAdmin(request: Request): MockUser | Response {
  const user = findUserByToken(request.headers.get('Authorization'));
  if (!user) return error(401, '인증이 만료되었습니다.');
  if (user.role !== 'ADMIN') return error(403, '시스템 관리자만 사용할 수 있습니다.');
  return user;
}

/** 메시지 ID를 뺀 저장 값 */
type Row = Omit<SaveMessage, 'messageId'>;

/** 앞뒤 공백을 지운 행 (값이 없으면 '') */
const trimRow = (r: Partial<SaveMessage>): Row => ({
  messageCode: r.messageCode?.trim() ?? '',
  messageLang: r.messageLang?.trim() ?? '',
  messageContent: r.messageContent?.trim() ?? '',
  useYn: (r.useYn?.trim() ?? '') as SaveMessage['useYn'],
});

/** 행마다 필수값·형식 검증. 오류 문구 또는 undefined */
function validate(rows: Row[]) {
  const languages = new Set((codeGroups.LANGUAGE ?? []).map((c) => c.code));
  for (const [i, r] of rows.entries()) {
    const row = `${i + 1}행의 `;
    const required: [keyof Row, string][] = [
      ['messageCode', '메시지 코드'],
      ['messageLang', '메시지 언어'],
      ['messageContent', '메시지 내용'],
      ['useYn', '사용여부'],
    ];
    const missing = required.find(([key]) => !r[key]);
    if (missing) return `${row}${missing[1]}은(는) 필수입니다.`;
    if (!CODE_PATTERN.test(r.messageCode)) {
      return `${row}메시지 코드는 영문 대문자 3자리와 숫자 4자리로 입력하세요. (예: COM0001)`;
    }
    if (!languages.has(r.messageLang)) return `${row}메시지 언어가 올바르지 않습니다.`;
    if (r.messageContent.length > CONTENT_MAX) return `${row}메시지 내용은 ${CONTENT_MAX}자 이내로 입력하세요.`;
    if (r.useYn !== 'Y' && r.useYn !== 'N') return `${row}사용여부는 Y 또는 N으로 입력하세요.`;
  }
  return undefined;
}

/** 코드 + 언어 중복 (요청 안 / excludeIds를 뺀 기존 메시지). 오류 문구 또는 undefined */
function findDuplicate(rows: Row[], excludeIds: number[]) {
  const keys = new Set<string>();
  for (const r of rows) {
    const key = `${r.messageCode}/${r.messageLang}`;
    const inDb = messages.some(
      (m) => !excludeIds.includes(m.messageId) && m.messageCode === r.messageCode && m.messageLang === r.messageLang,
    );
    if (keys.has(key) || inDb) return `${DUPLICATE} (${r.messageCode} / ${r.messageLang})`;
    keys.add(key);
  }
  return undefined;
}

export const messageHandlers = [
  http.get(`${API}/messages`, async ({ request }) => {
    await delay(200);
    const user = requireAdmin(request);
    if (user instanceof Response) return user;

    const q = new URL(request.url).searchParams;
    const code = q.get('messageCode')?.trim() ?? '';
    const content = q.get('messageContent')?.trim() ?? '';
    const rows = messages
      .filter((m) => (!code || includes(m.messageCode, code)) && (!content || includes(m.messageContent, content)))
      // 코드 → 언어 순 (localeCompare: 문자열 비교 결과를 -1/0/1로)
      .sort((a, b) => a.messageCode.localeCompare(b.messageCode) || a.messageLang.localeCompare(b.messageLang));
    return HttpResponse.json(rows);
  }),

  http.post(`${API}/messages`, async ({ request }) => {
    await delay(300);
    const user = requireAdmin(request);
    if (user instanceof Response) return user;

    const body = (await request.json()) as MessageSaveRequest;
    if (!body?.messages?.length) return error(400, '저장할 메시지를 1건 이상 입력하세요.');
    // 같은 메시지 ID가 두 번 오면 400. messageId == null: null·undefined(필드 없음) 모두 신규 행
    const updateIds = new Set<number>();
    for (const [i, r] of body.messages.entries()) {
      if (r.messageId == null) continue;
      if (updateIds.has(r.messageId)) {
        return error(400, `${i + 1}행의 메시지가 이미 앞 행에 있습니다. 같은 메시지는 한 번만 수정할 수 있습니다.`);
      }
      updateIds.add(r.messageId);
    }
    const rows = body.messages.map(trimRow);
    const invalid = validate(rows);
    if (invalid) return error(400, invalid);
    // 수정 행의 대상 (신규 행은 undefined)
    const targets = body.messages.map((r) =>
      r.messageId == null ? undefined : messages.find((m) => m.messageId === r.messageId),
    );
    const notFound = body.messages.findIndex((r, i) => r.messageId != null && !targets[i]);
    if (notFound >= 0) return error(404, `${notFound + 1}행의 메시지를 찾을 수 없습니다.`);
    // 함께 수정하는 행은 요청 안에서 비교하므로 기존 메시지 비교에서는 뺀다 (두 행의 코드를 맞바꾸는 경우 등)
    const duplicate = findDuplicate(rows, [...updateIds]);
    if (duplicate) return error(409, duplicate);

    // 검증을 모두 통과한 뒤 수정 → 등록 (백엔드와 같은 순서)
    const at = now();
    let createdCount = 0;
    let updatedCount = 0;
    let nextId = messages.reduce((max, m) => Math.max(max, m.messageId), 0) + 1;
    rows.forEach((r, i) => {
      const target = targets[i];
      if (!target) return;
      // Object.assign(대상, 값): 목 "DB" 행을 직접 고친다 (화면 코드에서는 이렇게 하지 않음)
      Object.assign(target, r, { updatedAt: at, updatedBy: user.userId });
      updatedCount += 1;
    });
    rows.forEach((r, i) => {
      if (body.messages[i].messageId != null) return;
      const created: Message = {
        ...r,
        messageId: nextId++,
        createdAt: at,
        createdBy: user.userId,
        updatedAt: at,
        updatedBy: user.userId,
      };
      messages.push(created);
      createdCount += 1;
    });
    return HttpResponse.json<MessageSaveResponse>({ createdCount, updatedCount });
  }),

  http.post(`${API}/messages/cache/refresh`, async ({ request }) => {
    await delay(200);
    const user = requireAdmin(request);
    if (user instanceof Response) return user;
    // 204 No Content: 본문 없는 성공 응답
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(`${API}/messages/bundle`, ({ request }) => {
    if (!findUserByToken(request.headers.get('Authorization'))) return error(401, '인증이 만료되었습니다.');
    const lang = new URL(request.url).searchParams.get('lang')?.trim();
    if (!lang) return error(400, '언어를 입력하세요.');
    const bundle = Object.fromEntries(
      messages.filter((m) => m.messageLang === lang && m.useYn === 'Y').map((m) => [m.messageCode, m.messageContent]),
    );
    return HttpResponse.json(bundle);
  }),
];
