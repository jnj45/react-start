/**
 * 구매요청 샘플데이터 (MSW 전용) — 구매요청등록 목록/품목 그리드와 상세조회 팝업용
 *
 * 상태·품목구분·요청구분·내외자·결재상태 등은 공통코드 값(mocks/data/codes.ts)으로 저장한다.
 * 화면에는 그리드·라디오가 코드명으로 바꿔 보여준다. 일부 행은 사용여부 N인 코드(보류·자산·수시·회수)를 갖고 있어
 * "검색조건에는 없지만 그리드에는 이름이 보이는" 경우를 확인할 수 있다.
 */
import dayjs from 'dayjs';
import type {
  Attachment,
  PurchaseRequest,
  PurchaseRequestDetailResponse,
  PurchaseRequestItem,
} from '../../shared/api/generated/model';
import { itemPool } from './items';

// 구매요청 15건. [상태, 품목구분, 요청구분, 결재상태, 구매요청명, 요청부서, 구매요청자, 구매담당자(접수 전이면 '')]
type Seed = [string, string, string, string, string, string, string, string];
const seeds: Seed[] = [
  ['DRAFT', 'GOODS', 'REGULAR', 'NONE', '본사 사무용 소모품 구매', '총무팀', '김민지', ''],
  ['REQUESTED', 'GOODS', 'URGENT', 'IN_PROGRESS', '신규 입사자 업무용 비품 구매', '인사팀', '이도윤', ''],
  ['RECEIVED', 'SERVICE', 'REGULAR', 'APPROVED', '2027년 본사 시설 경비 용역', '총무팀', '박서준', '양근호'],
  ['RECEIVED', 'CONSTRUCTION', 'REGULAR', 'APPROVED', '제2공장 전기 설비 증설 공사', '설비팀', '최유나', '양근호'],
  ['REJECTED', 'GOODS', 'RETURN', 'REJECTED', '회의실 모니터 반품', 'IT운영팀', '정하준', '한지수'],
  ['DONE', 'GOODS', 'REGULAR', 'APPROVED', '사무용 가구 교체 (3층)', '총무팀', '김민지', '한지수'],
  ['RECEIVED', 'SERVICE', 'URGENT', 'APPROVED', '전산 장비 긴급 유지보수', 'IT운영팀', '정하준', '양근호'],
  ['HOLD', 'ASSET', 'SPOT', 'APPROVED', '물류센터 지게차 도입', '물류팀', '오세훈', '한지수'],
  ['DRAFT', 'CONSTRUCTION', 'REGULAR', 'RECALLED', '본관 옥상 방수 공사', '설비팀', '최유나', ''],
  ['REQUESTED', 'SERVICE', 'REGULAR', 'IN_PROGRESS', '사무동 청소 용역 (상반기)', '총무팀', '박서준', ''],
  ['RECEIVED', 'GOODS', 'URGENT', 'APPROVED', '프린터 토너 긴급 보충', 'PMO', '양근호', '양근호'],
  ['DONE', 'CONSTRUCTION', 'REGULAR', 'APPROVED', '제1공장 소방 설비 보강 공사', '안전환경팀', '윤채원', '양근호'],
  ['RECEIVED', 'ASSET', 'SPOT', 'APPROVED', '영업팀 노트북 교체', '영업기획팀', '서지호', '한지수'],
  ['REJECTED', 'SERVICE', 'URGENT', 'REJECTED', '임시 경비 인력 추가 투입', '총무팀', '이도윤', '한지수'],
  [
    'RECEIVED',
    'GOODS',
    'REGULAR',
    'APPROVED',
    '[물품] OOOO사업장 소모품/비품 공급계약 -총무',
    'PMO',
    '양근호',
    '양근호',
  ],
];

// 구매요청 상태 → 품목의 구매진행상태
const progressByStatus: Record<string, string> = {
  DRAFT: '작성중',
  REQUESTED: '구매요청',
  RECEIVED: '구매요청접수',
  REJECTED: '반려',
  DONE: '발주완료',
  HOLD: '보류',
};

// 구매요청자 이름 → 사용자ID (샘플 계정 admin/user1과 겹치지 않음 → 샘플 작성중 건은 user1이 수정할 수 없다)
const requesterIds: Record<string, string> = {
  김민지: 'kimmj',
  이도윤: 'leedy',
  박서준: 'parksj',
  최유나: 'choiyn',
  정하준: 'jeonghj',
  오세훈: 'ohsh',
  양근호: 'yanggh',
  윤채원: 'yooncw',
  서지호: 'seojh',
};

const pad = (n: number) => String(n).padStart(2, '0');
const DATE = 'YYYY-MM-DD';

/**
 * 요청일자는 "오늘" 기준으로 만든다 → 언제 실행해도 기본 검색조건(최근 1개월)에 일부가 조회된다.
 * 15번(최신)은 오늘, 번호가 하나 작아질수록 5일씩 과거 → 1번은 70일 전.
 * 따라서 최근 1개월 기본 조회 시 9~15번(7건), 기간을 3개월로 넓히면 15건 모두 조회된다.
 */
const reqDateOf = (no: number) =>
  dayjs()
    .subtract((15 - no) * 5, 'day')
    .format(DATE);
const RECEIVED_STATUSES = ['RECEIVED', 'DONE', 'HOLD', 'REJECTED'];

// 일부 요청에만 첨부파일을 둔다 (요청번호 → 파일 목록)
const attachmentsByNo: Record<number, Attachment[]> = {
  3: [{ fileId: 'F0301', fileName: '경비용역_과업지시서.pdf', size: 482_133 }],
  4: [
    { fileId: 'F0401', fileName: '전기설비_설계도면.dwg', size: 3_215_870 },
    { fileId: 'F0402', fileName: '공사내역서.xlsx', size: 88_412 },
  ],
  12: [{ fileId: 'F1201', fileName: '소방설비_점검결과.pdf', size: 1_204_551 }],
};

// 화면에는 최신순(15번 → 1번)으로 보이도록 뒤집는다.
// 목록 API도 이 상세 데이터를 그대로 쓴다 (목록 화면은 필요한 필드만 사용).
export const purchaseRequestDetails: PurchaseRequestDetailResponse[] = seeds
  .map(([prStatus, itemType, reqType, approvalStatus, prName, reqDept, requester, buyer], i) => {
    const no = i + 1;
    const isService = itemType === 'SERVICE';
    const isForeign = no % 5 === 0;
    return {
      prNo: `PR20261200${pad(no)}`,
      prStatus,
      itemType,
      reqType,
      prName,
      dueDate: `2027-${pad(1 + (no % 6))}-${no % 2 ? '15' : '30'}`,
      // 계약기간은 용역만 1년, 그 외는 비워 둔다
      contractStart: isService ? '2027-01-01' : '',
      contractEnd: isService ? '2027-12-31' : '',
      inOut: isForeign ? 'FOREIGN' : 'DOMESTIC',
      reqDept,
      requester,
      requesterId: requesterIds[requester] ?? '',
      reqDate: reqDateOf(no),
      buyer,
      receiptDate: RECEIVED_STATUSES.includes(prStatus) ? dayjs(reqDateOf(no)).add(2, 'day').format(DATE) : '',
      approvalStatus,
      company: no === 8 ? 'ECTRADE' : no % 4 === 0 ? 'ECTECH' : 'ECBANK', // 8번은 사용 중지된 회사 코드
      contractType: isService ? 'UNIT_PRICE' : 'GENERAL',
      currency: isForeign ? 'USD' : 'KRW',
      budget: isForeign ? 25_000 * no : 5_000_000 * no,
      approvalNo: approvalStatus === 'NONE' ? '' : `AP2026110000${pad(no)}`,
      remark: no % 3 === 0 ? `${reqDept} 요청 건입니다. 납품 일정은 담당자와 협의 바랍니다.` : '',
      attachments: attachmentsByNo[no] ?? [],
    };
  })
  .reverse();

/** 목록용 (같은 객체를 목록 타입으로 본다) */
export const purchaseRequests: PurchaseRequest[] = purchaseRequestDetails;

// 구매요청번호별 품목. 요청마다 후보에서 고르는 시작 위치·개수·수량을 다르게 해 서로 다른 목록이 되게 한다.
export const purchaseRequestItems: Record<string, PurchaseRequestItem[]> = Object.fromEntries(
  purchaseRequests.map((pr) => {
    const no = Number(pr.prNo.slice(-2));
    const pool = itemPool[pr.itemType] ?? [];
    const count = Math.min(pool.length, 1 + (no % 4)); // 1~4건
    const items = Array.from({ length: count }, (_, k) => {
      const seed = pool[(no + k) % pool.length];
      return {
        seq: k + 1,
        progressStatus: progressByStatus[pr.prStatus] ?? '',
        ...seed, // 객체 펼치기: 후보 품목의 필드를 그대로 복사
        // 월 단위 용역은 12개월, 식 단위 공사는 1식, 나머지는 1~20 사이로 요청마다 다르게
        qty: seed.reqUnit === '월' ? 12 : seed.reqUnit === '식' ? 1 : ((no * 7 + k * 3) % 20) + 1,
        deliveryPlace: pr.reqDept === 'PMO' ? '본사 PMO' : `본사 ${pr.reqDept}`,
        remark: k === 0 && pr.reqType === 'URGENT' ? '긴급 납품 요망' : '',
      };
    });
    return [pr.prNo, items];
  }),
);
