/**
 * 공통코드 샘플데이터 (MSW 전용). GET /codes/:groupCode 로 조회한다.
 *
 * useYn(사용여부)
 *   - 'Y' : 현재 사용하는 코드 → 검색조건 콤보박스에 나온다 (?useYn=Y 로 조회)
 *   - 'N' : 더 이상 새로 쓰지 않는 코드 → 검색조건에는 안 나오지만,
 *           예전에 저장된 데이터가 이 코드를 갖고 있을 수 있으므로 그리드에서는 이름을 보여줘야 한다 (전체 조회)
 */
import type { CodeItem } from '../../shared/api/generated/model';

export const codeGroups: Record<string, CodeItem[]> = {
  COMPANY: [
    { code: 'ECBANK', name: '이씨뱅크', useYn: 'Y' },
    { code: 'ECTECH', name: '이씨테크', useYn: 'Y' },
    { code: 'ECTRADE', name: '이씨상사', useYn: 'N' },
  ],
  PR_STATUS: [
    { code: 'DRAFT', name: '작성중', useYn: 'Y' },
    { code: 'REQUESTED', name: '구매요청', useYn: 'Y' },
    { code: 'RECEIVED', name: '접수', useYn: 'Y' },
    { code: 'REJECTED', name: '반려', useYn: 'Y' },
    { code: 'DONE', name: '완료', useYn: 'Y' },
    { code: 'HOLD', name: '보류', useYn: 'N' },
  ],
  ITEM_TYPE: [
    { code: 'GOODS', name: '물품', useYn: 'Y' },
    { code: 'CONSTRUCTION', name: '공사', useYn: 'Y' },
    { code: 'SERVICE', name: '용역', useYn: 'Y' },
    { code: 'ASSET', name: '자산', useYn: 'N' },
  ],
  REQ_TYPE: [
    { code: 'REGULAR', name: '정규', useYn: 'Y' },
    { code: 'URGENT', name: '긴급', useYn: 'Y' },
    { code: 'RETURN', name: '반품', useYn: 'Y' },
    { code: 'SPOT', name: '수시', useYn: 'N' },
  ],
  IN_OUT: [
    { code: 'DOMESTIC', name: '내자', useYn: 'Y' },
    { code: 'FOREIGN', name: '외자', useYn: 'Y' },
  ],
  CONTRACT_TYPE: [
    { code: 'GENERAL', name: '일반구매', useYn: 'Y' },
    { code: 'UNIT_PRICE', name: '단가계약', useYn: 'Y' },
  ],
  CURRENCY: [
    { code: 'KRW', name: 'KRW', useYn: 'Y' },
    { code: 'USD', name: 'USD', useYn: 'Y' },
    { code: 'EUR', name: 'EUR', useYn: 'Y' },
  ],
  APPROVAL_STATUS: [
    { code: 'NONE', name: '미상신', useYn: 'Y' },
    { code: 'IN_PROGRESS', name: '결재중', useYn: 'Y' },
    { code: 'APPROVED', name: '결재완료', useYn: 'Y' },
    { code: 'REJECTED', name: '반려', useYn: 'Y' },
    { code: 'RECALLED', name: '회수', useYn: 'N' },
  ],
  LANGUAGE: [
    { code: 'ko', name: '한국어', useYn: 'Y' },
    { code: 'en', name: 'English', useYn: 'Y' },
  ],
};
