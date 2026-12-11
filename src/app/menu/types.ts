/**
 * 메뉴 화면용 타입. 서버 응답 타입 MenuNode(GET /menus)는 shared/api/generated/model 에서 자동 생성된다.
 *
 * 메뉴는 최대 3단계 트리다.
 *   1단계(GNB 대메뉴) > 2단계(메뉴 그룹) > 3단계(화면)
 * - children이 없는 메뉴가 실제 "화면"이며 path를 가진다. (2단계에서 끝나는 메뉴도 있음. 예: 통계/실적)
 * - MenuNode의 path?·children?는 생략 가능한 속성. 재귀 타입: children 안에 다시 MenuNode가 들어간다.
 */

/** 화면(말단) 메뉴 + 화면 표시에 필요한 부가 정보 (menuIndex.ts에서 계산) */
export type MenuLeaf = {
  menuId: string;
  menuName: string;
  path: string;
  /** 1단계부터 자기 자신까지의 메뉴명. 예) ['구매요청', '구매요청', '구매요청등록'] */
  breadcrumb: string[];
};
