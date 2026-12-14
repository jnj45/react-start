/**
 * 구매요청 API 목 핸들러
 * - GET /purchase-requests?reqDateFrom=&reqDateTo=&company=&...   구매요청 목록 (검색조건으로 필터링)
 * - GET /purchase-requests/:prNo            구매요청 상세 (+ attachId의 사용 중인 첨부파일 목록)
 * - GET /purchase-requests/:prNo/items      구매요청 품목 목록
 * - POST /purchase-requests                 구매요청 등록 (임시저장 / 구매요청)
 * - PUT  /purchase-requests/:prNo           작성중 구매요청 수정 (저장 / 구매요청)
 *
 * 목록 검색조건 규칙 (실제 백엔드도 같은 규칙으로 구현할 것)
 *   - reqDateFrom/reqDateTo 필수, From <= To, 1년 이내 → 어기면 400 { message }
 *     (화면에서 먼저 검증하지만, 서버도 반드시 다시 검증한다)
 *   - 코드 조건(company, prStatus, itemType, reqType, approvalStatus): 값이 있으면 일치, ''(전체)면 조건 없음
 *   - 문자 조건(requester, reqDept, buyer, prNo, prName): 부분 일치(포함), 대소문자 무시
 *   - itemName: 품목 중 하나라도 품목명에 포함되면 해당 구매요청 조회
 *
 * 등록 규칙 (실제 백엔드도 같은 규칙으로 구현할 것)
 *   - 구매요청번호 채번: 'PR' + 등록 시점 년월(YYYYMM) + 그 달의 일련번호 4자리. 예) PR2026120016
 *   - action DRAFT  → 구매요청상태 DRAFT(작성중),      품목 구매진행상태 '작성중'
 *     action REQUEST → 구매요청상태 REQUESTED(구매요청), 품목 구매진행상태 '구매요청'
 *   - 구매요청자·요청부서는 로그인 토큰의 사용자로 정한다 (요청 본문 값을 믿지 않음)
 *   - 필수값은 화면에서 검증하지만 서버도 다시 검증한다 → 어기면 400 { message }
 *   - 구매요청일자는 요청 값과 관계없이 오늘(등록·수정 시점)로 저장한다
 *   - 납품기한·계약기간은 오늘 이후(오늘 포함)만. 계약기간은 단가계약(UNIT_PRICE)이면 필수, 아니면 비워서 저장
 *   - 목 데이터는 메모리에만 저장된다 (새로고침하면 등록한 건이 사라짐)
 *   - 첨부파일 ID(attachId)는 화면이 먼저 POST /attachments 로 받은 값. 업로드된 적 없는 ID면 400
 *
 * 수정 규칙
 *   - 구매요청자 본인만 (아니면 403), 상태가 DRAFT(작성중)인 건만 (아니면 409)
 *   - 회사·구매요청번호·구매요청자는 바꾸지 않는다. 품목은 보낸 목록으로 통째로 바꾼다 (순번 1부터 다시)
 *   - action은 등록과 같다: DRAFT → 작성중 유지, REQUEST → 구매요청
 *   - 첨부파일 ID를 비워 보내면 기존 값 유지
 */
import dayjs from 'dayjs';
import { delay, http, HttpResponse } from 'msw';
import { purchaseRequestDetails, purchaseRequestItems } from '../data/purchaseRequests';
import { findAttachments } from '../data/attachments';
import { hasAttachId } from './attachment';
import { findUserByToken } from './auth';
import type {
  PurchaseRequestDetailResponse,
  PurchaseRequestItem,
  PurchaseRequestSaveRequest,
  SaveItem,
} from '../../shared/api/generated/model';

const API = import.meta.env.VITE_API_BASE_URL;

const CODE_KEYS = ['company', 'prStatus', 'itemType', 'reqType', 'approvalStatus'] as const;
const TEXT_KEYS = ['requester', 'reqDept', 'buyer', 'prNo', 'prName'] as const;
const includes = (value: string, keyword: string) => value.toLowerCase().includes(keyword.toLowerCase());
const badRequest = (message: string) => HttpResponse.json({ message }, { status: 400 });

/** 구매요청번호 채번: PR + YYYYMM + 이번 달 마지막 일련번호 + 1 (4자리) */
function nextPrNo() {
  const prefix = `PR${dayjs().format('YYYYMM')}`;
  const lastSeq = purchaseRequestDetails
    .filter((d) => d.prNo.startsWith(prefix))
    .reduce((max, d) => Math.max(max, Number(d.prNo.slice(prefix.length)) || 0), 0);
  return `${prefix}${String(lastSeq + 1).padStart(4, '0')}`;
}

/**
 * normalize 결과: 요청 본문에서 생략 가능한 필드(remark?, 품목 spec? 등)를 모두 채운 모양.
 * [Required<T>] T의 선택 필드(?)를 모두 필수로 바꾼 타입
 */
type NormalizedSaveRequest = Required<Omit<PurchaseRequestSaveRequest, 'items'>> & { items: Required<SaveItem>[] };

/** 요청 본문의 품목 → 저장할 품목 (순번 1부터, 구매진행상태는 action으로 결정) */
function toItems(body: NormalizedSaveRequest): PurchaseRequestItem[] {
  const progressStatus = body.action === 'DRAFT' ? '작성중' : '구매요청';
  return body.items.map((it, i) => ({ ...it, seq: i + 1, progressStatus }));
}

/**
 * 서버가 정하는 값으로 바꾼다: 구매요청일자 = 오늘, 단가계약이 아니면 계약기간 비움,
 * 생략된 선택 필드는 빈 값으로 (백엔드 PurchaseRequestService와 같은 규칙: 문자열 '', 최소발주수량 0, 발주환산수량 1)
 */
function normalize(body: PurchaseRequestSaveRequest): NormalizedSaveRequest {
  const isUnitPrice = body.contractType === 'UNIT_PRICE';
  return {
    ...body,
    reqDate: dayjs().format('YYYY-MM-DD'),
    contractStart: isUnitPrice ? (body.contractStart ?? '') : '',
    contractEnd: isUnitPrice ? (body.contractEnd ?? '') : '',
    remark: body.remark ?? '',
    attachId: body.attachId?.trim() ?? '',
    // 기본값을 먼저 쓰고 ...it 으로 덮는다 → 요청에 있는 값은 그대로, 없는 필드만 기본값
    items: (body.items ?? []).map((it) => ({
      spec: '',
      reqUnit: '',
      orderUnit: '',
      minOrderQty: 0,
      orderConvQty: 1,
      model: '',
      remark: '',
      ...it,
    })),
  };
}

/** 서버 측 필수값 검증. 오류가 있으면 문구, 없으면 undefined */
function validate(body: PurchaseRequestSaveRequest) {
  const required: [keyof PurchaseRequestSaveRequest, string][] = [
    ['company', '회사'],
    ['prName', '구매요청명'],
    ['itemType', '품목구분'],
    ['contractType', '계약유형'],
    ['reqType', '요청구분'],
    ['inOut', '내/외자'],
    ['currency', '예산 통화'],
    ['dueDate', '납품기한'],
  ];
  const missing = required.find(([key]) => !String(body[key] ?? '').trim());
  if (missing) return `${missing[1]}은(는) 필수입니다.`;
  if (!(body.budget >= 0)) return '예산 금액은 0 이상이어야 합니다.';
  const today = dayjs().format('YYYY-MM-DD');
  if (body.dueDate < today) return '납품기한은 오늘 이후 날짜로 입력하세요.';
  if (body.contractType === 'UNIT_PRICE') {
    if (!body.contractStart || !body.contractEnd) return '단가계약은 계약기간을 입력하세요.';
    if (body.contractStart < today || body.contractEnd < today) return '계약기간은 오늘 이후 날짜로 입력하세요.';
    if (body.contractStart > body.contractEnd) return '계약 시작일은 종료일 이전이거나 같아야 합니다.';
  }
  if (!Array.isArray(body.items) || body.items.length === 0) return '구매요청품목을 1건 이상 등록하세요.';
  const badRow = body.items.findIndex((it) => !(it.qty > 0) || !it.deliveryPlace?.trim());
  if (badRow >= 0) return `구매요청품목 ${badRow + 1}행의 요청수량·납품장소를 확인하세요.`;
  if (body.attachId && !hasAttachId(body.attachId)) return '첨부파일 정보를 찾을 수 없습니다. 파일을 다시 올려 주세요.';
  return undefined;
}

export const purchaseHandlers = [
  http.get(`${API}/purchase-requests`, async ({ request }) => {
    await delay(300);
    // [MSW] 쿼리스트링은 request.url에서 URLSearchParams로 읽는다. 없는 값은 ''로 통일
    const q = new URL(request.url).searchParams;
    const get = (key: string) => q.get(key)?.trim() ?? '';

    const from = get('reqDateFrom');
    const to = get('reqDateTo');
    if (!from || !to) return HttpResponse.json({ message: '구매요청일자를 입력하세요.' }, { status: 400 });
    if (from > to) {
      return HttpResponse.json({ message: '시작일자는 종료일자 이전이거나 같아야 합니다.' }, { status: 400 });
    }
    if (!dayjs(to).isBefore(dayjs(from).add(1, 'year'))) {
      return HttpResponse.json({ message: '구매요청일자는 1년 이내로 조회할 수 있습니다.' }, { status: 400 });
    }

    const itemName = get('itemName');
    const rows = purchaseRequestDetails.filter(
      (pr) =>
        pr.reqDate >= from && // 'YYYY-MM-DD' 문자열은 사전순 비교 = 날짜순 비교
        pr.reqDate <= to &&
        CODE_KEYS.every((k) => !get(k) || pr[k] === get(k)) &&
        TEXT_KEYS.every((k) => !get(k) || includes(pr[k], get(k))) &&
        (!itemName || (purchaseRequestItems[pr.prNo] ?? []).some((it) => includes(it.itemName, itemName))),
    );
    return HttpResponse.json(rows);
  }),

  http.get<{ prNo: string }>(`${API}/purchase-requests/:prNo`, async ({ params }) => {
    await delay(200);
    const detail = purchaseRequestDetails.find((d) => d.prNo === params.prNo);
    if (!detail) return HttpResponse.json({ message: '구매요청을 찾을 수 없습니다.' }, { status: 404 });
    // 첨부파일 목록은 저장해 두지 않고 조회할 때 첨부파일 ID로 찾는다 (백엔드와 같음)
    const attachments = detail.attachId ? findAttachments(detail.attachId) : [];
    return HttpResponse.json({ ...detail, attachments });
  }),

  http.get<{ prNo: string }>(`${API}/purchase-requests/:prNo/items`, async ({ params }) => {
    await delay(150);
    return HttpResponse.json(purchaseRequestItems[params.prNo] ?? []);
  }),

  http.post(`${API}/purchase-requests`, async ({ request }) => {
    await delay(400);
    const user = findUserByToken(request.headers.get('Authorization'));
    if (!user) return HttpResponse.json({ message: '인증이 만료되었습니다.' }, { status: 401 });

    // [MSW] 요청 본문(JSON)은 request.json()으로 읽는다 (Promise라서 await)
    const body = normalize((await request.json()) as PurchaseRequestSaveRequest);
    const error = validate(body);
    if (error) return badRequest(error);

    const isDraft = body.action === 'DRAFT';
    const prNo = nextPrNo();
    const detail: PurchaseRequestDetailResponse = {
      prNo,
      prStatus: isDraft ? 'DRAFT' : 'REQUESTED',
      company: body.company,
      prName: body.prName.trim(),
      itemType: body.itemType,
      contractType: body.contractType,
      reqType: body.reqType,
      inOut: body.inOut,
      currency: body.currency,
      budget: body.budget,
      dueDate: body.dueDate,
      contractStart: body.contractStart,
      contractEnd: body.contractEnd,
      reqDept: user.deptName,
      requester: user.userName,
      requesterId: user.userId,
      reqDate: body.reqDate,
      buyer: '',
      receiptDate: '',
      approvalStatus: 'NONE',
      approvalNo: '',
      remark: body.remark,
      attachId: body.attachId,
      attachments: [],
    };
    // 최신 건이 목록 맨 위에 오도록 앞에 넣는다 (unshift)
    purchaseRequestDetails.unshift(detail);
    purchaseRequestItems[prNo] = toItems(body);
    return HttpResponse.json({ prNo }, { status: 201 });
  }),

  http.put<{ prNo: string }>(`${API}/purchase-requests/:prNo`, async ({ request, params }) => {
    await delay(400);
    const user = findUserByToken(request.headers.get('Authorization'));
    if (!user) return HttpResponse.json({ message: '인증이 만료되었습니다.' }, { status: 401 });

    const detail = purchaseRequestDetails.find((d) => d.prNo === params.prNo);
    if (!detail) return HttpResponse.json({ message: '구매요청을 찾을 수 없습니다.' }, { status: 404 });
    if (detail.requesterId !== user.userId) {
      return HttpResponse.json({ message: '본인이 작성한 구매요청만 수정할 수 있습니다.' }, { status: 403 });
    }
    if (detail.prStatus !== 'DRAFT') {
      return HttpResponse.json({ message: '작성중 상태인 구매요청만 수정할 수 있습니다.' }, { status: 409 });
    }

    // 회사는 바꿀 수 없으므로 기존 값으로 검증·저장한다
    const body = normalize({ ...((await request.json()) as PurchaseRequestSaveRequest), company: detail.company });
    const error = validate(body);
    if (error) return badRequest(error);

    // Object.assign(대상, 값): 대상 객체의 필드를 바꾼다 (목 "DB" 수정. 화면 코드에서는 이렇게 직접 바꾸지 않는다)
    Object.assign(detail, {
      prStatus: body.action === 'DRAFT' ? 'DRAFT' : 'REQUESTED',
      prName: body.prName.trim(),
      itemType: body.itemType,
      contractType: body.contractType,
      reqType: body.reqType,
      inOut: body.inOut,
      currency: body.currency,
      budget: body.budget,
      dueDate: body.dueDate,
      contractStart: body.contractStart,
      contractEnd: body.contractEnd,
      reqDate: body.reqDate,
      remark: body.remark,
      attachId: body.attachId || detail.attachId, // 비워 보내면 기존 값 유지
    });
    purchaseRequestItems[detail.prNo] = toItems(body);
    return HttpResponse.json({ prNo: detail.prNo });
  }),
];
