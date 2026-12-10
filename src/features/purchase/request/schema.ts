/**
 * 구매요청 스키마 (Zod 기본 사용법은 features/auth/schema.ts 참고)
 *   1. 검색조건 (구매요청등록 목록)
 *   2. 등록 폼 기본정보 (등록 팝업)
 *   3. 품목 한 행 (등록 팝업 그리드) — 그리드 셀 검증에도 같은 스키마를 쓴다
 *
 * [검색조건] 드롭다운의 '전체'는 빈 문자열('')로 표현한다.
 * 구매요청일자(필수) 검증 — 오류 문구는 날짜 입력칸 아래에 표시된다.
 *   1) 시작일·종료일 모두 입력
 *   2) 시작일 <= 종료일
 *   3) 기간은 1년 이내 (종료일 < 시작일 + 1년. 예: 2026-01-01 ~ 2026-12-31 까지 가능)
 */
import dayjs from 'dayjs';
import { z } from 'zod';
import { byteLength } from '../../../shared/utils/text';

/** 조회 가능한 최대 기간(년) */
export const MAX_SEARCH_YEARS = 1;

const reqDateSchema = z
  .tuple([z.string(), z.string()])
  // refine: 기본 검증 뒤에 붙이는 사용자 정의 검증. 함수가 false를 반환하면 오류.
  // abort: true → 이 검사가 실패하면 뒤의 refine은 실행하지 않는다 (빈 값으로 날짜 비교를 하지 않도록)
  .refine(([from, to]) => !!from && !!to, { message: '구매요청일자를 입력하세요.', abort: true })
  .refine(([from, to]) => from <= to, { message: '시작일자는 종료일자 이전이거나 같아야 합니다.', abort: true })
  .refine(([from, to]) => dayjs(to).isBefore(dayjs(from).add(MAX_SEARCH_YEARS, 'year')), {
    message: `구매요청일자는 ${MAX_SEARCH_YEARS}년 이내로 조회할 수 있습니다.`,
  });

export const PurchaseRequestSearchSchema = z.object({
  company: z.string().min(1, '회사를 선택하세요.'),
  reqDate: reqDateSchema,
  prStatus: z.string(),
  itemType: z.string(),
  reqType: z.string(),
  requester: z.string(),
  reqDept: z.string(),
  buyer: z.string(),
  prNo: z.string(),
  prName: z.string(),
  itemName: z.string(),
  approvalStatus: z.string(),
});

export type PurchaseRequestSearch = z.infer<typeof PurchaseRequestSearchSchema>;

/** 검색조건 초기값 (화면 처음 열 때·초기화 버튼). 요청일자는 최근 1개월 */
export function defaultSearch(): PurchaseRequestSearch {
  return {
    company: 'ECBANK',
    reqDate: [dayjs().subtract(1, 'month').format('YYYY-MM-DD'), dayjs().format('YYYY-MM-DD')],
    prStatus: '',
    itemType: '',
    reqType: '',
    requester: '',
    reqDept: '',
    buyer: '',
    prNo: '',
    prName: '',
    itemName: '',
    approvalStatus: '',
  };
}

/* ───────────────────────── 2. 등록 폼 기본정보 ───────────────────────── */

export const REMARK_MAX_BYTES = 1000;

/** 계약기간을 입력하는 계약유형 (공통코드 CONTRACT_TYPE). 그 외(일반구매)는 계약기간을 비운다 */
export const UNIT_PRICE_CONTRACT = 'UNIT_PRICE';

/** 오늘 날짜 'YYYY-MM-DD'. 검증할 때마다 다시 계산한다 (자정을 넘겨 화면을 계속 열어 둔 경우 대비) */
export const today = () => dayjs().format('YYYY-MM-DD');

/** 날짜가 비었거나 오늘 이후(오늘 포함)인지. 'YYYY-MM-DD' 문자열은 사전순 비교 = 날짜순 비교 */
const notPast = (v: string) => !v || v >= today();

/** 선택 필수 항목(라디오·콤보): 값이 ''이면 오류 */
const requiredCode = (label: string) => z.string().min(1, `${label}을(를) 선택하세요.`);

/**
 * 등록·수정 팝업 기본정보. 임시저장·저장·구매요청 모두 같은 기준으로 검증한다.
 * 구매요청번호·진행상태·구매요청자는 서버가 정하므로 폼 값에 넣지 않는다.
 *   - 납품기한·계약기간: 오늘 이후(오늘 포함)만
 *   - 계약기간: 단가계약이면 시작일·종료일 필수, 그 외에는 입력하지 않음(화면에서 비우고 막는다)
 *   - 구매요청일자: 항상 오늘 (화면에서 수정 불가, 서버도 저장 시 오늘로 정함)
 */
export const PurchaseRequestFormSchema = z
  .object({
    company: requiredCode('회사'),
    prName: z.string().trim().min(1, '구매요청명을 입력하세요.').max(200, '구매요청명은 200자 이내로 입력하세요.'),
    itemType: requiredCode('품목구분'),
    contractType: requiredCode('계약유형'),
    reqType: requiredCode('요청구분'),
    inOut: requiredCode('내/외자'),
    currency: requiredCode('예산 통화'),
    // { error }: 값이 숫자가 아닐 때(칸을 비워 null) 보여 줄 문구 (Zod 4 문법)
    budget: z.number({ error: '예산 금액을 입력하세요.' }).min(0, '예산 금액은 0 이상이어야 합니다.'),
    dueDate: z.string().min(1, '납품기한을 입력하세요.').refine(notPast, '납품기한은 오늘 이후 날짜로 입력하세요.'),
    contractStart: z.string().refine(notPast, '계약 시작일은 오늘 이후 날짜로 입력하세요.'),
    contractEnd: z.string().refine(notPast, '계약 종료일은 오늘 이후 날짜로 입력하세요.'),
    reqDate: z.string().min(1, '구매요청일자를 입력하세요.'),
    remark: z
      .string()
      .refine(
        (v) => byteLength(v) <= REMARK_MAX_BYTES,
        `비고는 ${REMARK_MAX_BYTES.toLocaleString()} Byte 이내로 입력하세요.`,
      ),
  })
  // 여러 필드를 함께 보는 검증은 object 뒤에 refine. path: 오류를 표시할 입력칸
  .refine((v) => v.contractType !== UNIT_PRICE_CONTRACT || !!v.contractStart, {
    message: '단가계약은 계약 시작일을 입력하세요.',
    path: ['contractStart'],
  })
  .refine((v) => v.contractType !== UNIT_PRICE_CONTRACT || !!v.contractEnd, {
    message: '단가계약은 계약 종료일을 입력하세요.',
    path: ['contractEnd'],
  })
  .refine((v) => !v.contractStart || !v.contractEnd || v.contractStart <= v.contractEnd, {
    message: '계약 시작일은 종료일 이전이거나 같아야 합니다.',
    path: ['contractEnd'],
  });

export type PurchaseRequestForm = z.infer<typeof PurchaseRequestFormSchema>;

/** 등록 팝업 초기값: 회사는 목록 검색조건 값, 통화 KRW·금액 0, 구매요청일자 오늘, 나머지는 빈 값 */
export function defaultRequestForm(company: string): PurchaseRequestForm {
  return {
    company,
    prName: '',
    itemType: '',
    contractType: '',
    reqType: '',
    inOut: '',
    currency: 'KRW',
    budget: 0,
    dueDate: '',
    contractStart: '',
    contractEnd: '',
    reqDate: today(),
    remark: '',
  };
}

/* ───────────────────────── 3. 품목 한 행 ───────────────────────── */

/**
 * 구매요청품목 한 행 검증 (사용자가 입력하는 열만 검사. 나머지는 품목검색에서 가져온 값)
 * 등록 팝업에서 행마다 safeParse 하고, 오류가 있으면 그 행·열로 커서를 옮긴다.
 * issue.path[0]이 열 이름(qty 등)이 되므로 필드명을 그리드 열 이름과 같게 둔다.
 */
export const PurchaseRequestItemSchema = z.object({
  qty: z
    .number({ error: '요청수량을 입력하세요.' })
    .int('요청수량은 정수로 입력하세요.')
    .positive('요청수량은 0보다 커야 합니다.'),
  deliveryPlace: z.string().trim().min(1, '납품장소를 입력하세요.').max(100, '납품장소는 100자 이내로 입력하세요.'),
  model: z.string().max(100, '모델명은 100자 이내로 입력하세요.'),
  remark: z.string().max(200, '비고는 200자 이내로 입력하세요.'),
});
