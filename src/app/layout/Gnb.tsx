/**
 * GNB(상단 대메뉴): 1단계 메뉴를 가로로 나열하고, 마우스를 올리면 2·3단계 메뉴를 드롭다운으로 보여준다.
 * - 하위 메뉴가 많은 대메뉴(예: 시스템관리)는 2열로 펼친다.
 * - 오른쪽 절반의 대메뉴는 드롭다운을 오른쪽 기준으로 붙여 화면 밖으로 나가지 않게 한다.
 */
import { useState } from 'react';
import type { MenuNode } from '../../shared/api/generated/model';
import { countMenuLines } from '../menu/menuIndex';
import { useMdi } from '../menu/useMdi';

/** 드롭다운 줄 수(그룹+화면)가 이보다 많으면 2열로 표시 */
const TWO_COLUMN_LINES = 15;

export function Gnb() {
  const { index, activeId, openMenu } = useMdi();
  // 현재 마우스가 올라간 대메뉴 id (없으면 null)
  const [hoverId, setHoverId] = useState<string | null>(null);

  if (!index) return <nav className="app-gnb" />;
  const roots = index.tree;
  // 활성 탭이 속한 대메뉴는 강조 표시 (menuId가 'purchase.request.register'면 대메뉴는 'purchase')
  const activeRootId = activeId?.split('.')[0];

  const handleOpen = (menuId: string) => {
    setHoverId(null);
    openMenu(menuId);
  };

  return (
    <nav className="app-gnb" aria-label="주 메뉴">
      <ul className="gnb-list">
        {roots.map((root, i) => (
          <li
            key={root.menuId}
            className="gnb-item"
            onMouseEnter={() => setHoverId(root.menuId)}
            onMouseLeave={() => setHoverId(null)}
          >
            <button
              type="button"
              className={`gnb-label${root.menuId === activeRootId || root.menuId === hoverId ? ' is-active' : ''}`}
              aria-expanded={root.menuId === hoverId}
              // 키보드 사용자를 위해 클릭/포커스로도 열 수 있게 한다.
              onClick={() => setHoverId(hoverId === root.menuId ? null : root.menuId)}
            >
              {root.menuName}
            </button>
            {root.menuId === hoverId && (
              <GnbDropdown root={root} alignRight={i >= roots.length / 2} onOpen={handleOpen} />
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

// 같은 파일 안에서만 쓰는 작은 컴포넌트는 export하지 않고 함께 둘 수 있다.
function GnbDropdown({
  root,
  alignRight,
  onOpen,
}: {
  root: MenuNode;
  alignRight: boolean;
  onOpen: (menuId: string) => void;
}) {
  const twoColumns = countMenuLines(root) > TWO_COLUMN_LINES;
  return (
    <div className={`gnb-dropdown${alignRight ? ' align-right' : ''}${twoColumns ? ' two-columns' : ''}`}>
      {root.children?.map((group) =>
        group.children ? (
          <div key={group.menuId} className="gnb-group">
            <div className="gnb-group-title">{group.menuName}</div>
            <ul>
              {group.children.map((leaf) => (
                <li key={leaf.menuId}>
                  <button type="button" className="gnb-leaf" onClick={() => onOpen(leaf.menuId)}>
                    - {leaf.menuName}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          // 하위 메뉴가 없는 2단계 메뉴는 그룹 제목 자체가 화면 링크
          <div key={group.menuId} className="gnb-group">
            <button type="button" className="gnb-group-title gnb-group-link" onClick={() => onOpen(group.menuId)}>
              {group.menuName}
            </button>
          </div>
        ),
      )}
    </div>
  );
}
