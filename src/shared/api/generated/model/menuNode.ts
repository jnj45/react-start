/**
 * react-start API v1 — orval 자동 생성. 직접 수정하지 말고 pnpm api:gen 으로 다시 생성
 */

/**
 * 메뉴 트리 노드. 그룹 메뉴는 children만, 화면 메뉴는 path만 가진다
 */
export interface MenuNode {
  /** 메뉴 ID */
  menuId: string;
  /** 메뉴명 */
  menuName: string;
  /** 화면 경로 (화면 메뉴만) */
  path?: string;
  /** 하위 메뉴 (그룹 메뉴만) */
  children?: MenuNode[];
}
