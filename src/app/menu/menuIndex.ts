/**
 * 메뉴 트리를 빠르게 찾아볼 수 있는 색인(index)으로 변환
 * - byId:   menuId → 화면 메뉴 정보 (탭 제목, 화면 제목 줄의 위치 경로 표시용)
 * - byPath: URL     → 화면 메뉴 정보 (주소창 URL로 어떤 탭을 열지 판단)
 *
 * [useMemo] 계산 결과를 기억해 두는 Hook. 의존값(data)이 바뀔 때만 다시 계산한다.
 *   렌더링마다 트리 전체를 다시 훑지 않도록 할 때 사용한다.
 */
import { useMemo } from 'react';
import { useMenus } from './api';
import type { MenuNode } from '../../shared/api/generated/model';
import type { MenuLeaf } from './types';

export type MenuIndex = {
  tree: MenuNode[];
  byId: Map<string, MenuLeaf>;
  byPath: Map<string, MenuLeaf>;
};

export function buildMenuIndex(tree: MenuNode[]): MenuIndex {
  const byId = new Map<string, MenuLeaf>();
  const byPath = new Map<string, MenuLeaf>();

  // 재귀 함수: 자식이 있으면 자기 자신을 다시 호출해 트리 끝까지 내려간다.
  const walk = (nodes: MenuNode[], parentNames: string[]) => {
    for (const node of nodes) {
      const names = [...parentNames, node.menuName];
      if (node.children) {
        walk(node.children, names);
      } else if (node.path) {
        const leaf: MenuLeaf = { menuId: node.menuId, menuName: node.menuName, path: node.path, breadcrumb: names };
        byId.set(leaf.menuId, leaf);
        byPath.set(leaf.path, leaf);
      }
    }
  };
  walk(tree, []);
  return { tree, byId, byPath };
}

/** 메뉴 색인 Hook. 메뉴 조회 전에는 undefined */
export function useMenuIndex(): MenuIndex | undefined {
  const { data } = useMenus();
  return useMemo(() => (data ? buildMenuIndex(data) : undefined), [data]);
}

/** 메뉴명에 keyword가 포함된 메뉴와 그 상위 메뉴만 남긴 트리 (전체메뉴 검색용) */
export function filterMenuTree(nodes: MenuNode[], keyword: string): MenuNode[] {
  const kw = keyword.trim().toLowerCase();
  if (!kw) return nodes;
  return nodes.flatMap((node) => {
    // 상위 메뉴명이 일치하면 하위 전체를 보여준다.
    if (node.menuName.toLowerCase().includes(kw)) return [node];
    const children = node.children ? filterMenuTree(node.children, kw) : [];
    return children.length > 0 ? [{ ...node, children }] : [];
  });
}

/** 화면(말단) 메뉴 개수 + 그룹 개수 (GNB 드롭다운을 2열로 펼칠지 판단) */
export function countMenuLines(node: MenuNode): number {
  return (node.children ?? []).reduce((sum, child) => sum + 1 + (child.children?.length ?? 0), 0);
}
