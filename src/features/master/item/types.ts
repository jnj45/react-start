/**
 * 품목 화면용 타입 (TypeScript 타입 문법은 features/auth/types.ts 참고)
 * 서버 타입 Item(GET /items 결과 한 행)·ItemSearchParams(조회 조건)는 shared/api/generated/model 에서 자동 생성된다.
 */

/** 품목검색 팝업의 검색조건 폼 값. 입력칸이 항상 있으므로 필수(빈 문자열 = 조건 없음). ItemSearchParams에 그대로 넘길 수 있다 */
export type ItemSearch = {
  itemCode: string;
  itemName: string;
};
