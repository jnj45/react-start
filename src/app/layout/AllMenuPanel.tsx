/**
 * LNB '전체메뉴' 패널: 메뉴검색 + 1단계 아코디언 > 2단계 그룹(접기 가능) > 3단계 화면
 * - 검색어를 입력하면 일치하는 메뉴만 남기고 모두 펼쳐서 보여준다.
 */
import { useState } from 'react';
import { Collapse, Empty, Input } from 'antd';
import { DownOutlined, RightOutlined, SearchOutlined } from '@ant-design/icons';
import { filterMenuTree } from '../menu/menuIndex';
import { useMdi } from '../menu/useMdi';
import type { MenuNode } from '../../shared/api/generated/model';
import { LnbPanel } from './LnbPanel';

export function AllMenuPanel({ onClose }: { onClose: () => void }) {
  const { index, activeId, openMenu } = useMdi();
  const [keyword, setKeyword] = useState('');
  // 펼친 1단계 메뉴. 처음에는 현재 화면이 속한 대메뉴를 펼쳐 둔다.
  const [openRootId, setOpenRootId] = useState(activeId?.split('.')[0]);
  // 접힌 2단계 그룹 id 모음 (Set: 중복 없는 값 집합)
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());

  const tree = index ? filterMenuTree(index.tree, keyword) : [];
  const searching = keyword.trim() !== '';

  const handleOpen = (menuId: string) => {
    openMenu(menuId);
    onClose();
  };

  const toggleGroup = (groupId: string) => {
    // state가 Set/배열/객체면 기존 값을 고치지 말고 복사본을 만들어 바꾼 뒤 set 함수에 넘긴다.
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
  };

  const renderGroup = (group: MenuNode) => {
    if (!group.children) {
      return (
        <button
          key={group.menuId}
          type="button"
          className="lnb-group-title lnb-group-link"
          onClick={() => handleOpen(group.menuId)}
        >
          {group.menuName}
        </button>
      );
    }
    const collapsed = !searching && collapsedGroups.has(group.menuId);
    return (
      <div key={group.menuId} className="lnb-group">
        <button
          type="button"
          className="lnb-group-title"
          aria-expanded={!collapsed}
          onClick={() => toggleGroup(group.menuId)}
        >
          {group.menuName}
          {collapsed ? <RightOutlined /> : <DownOutlined />}
        </button>
        {!collapsed && (
          <ul className="lnb-leaf-list">
            {group.children.map((leaf) => (
              <li key={leaf.menuId}>
                <button
                  type="button"
                  className={`lnb-leaf${leaf.menuId === activeId ? ' is-active' : ''}`}
                  onClick={() => handleOpen(leaf.menuId)}
                >
                  - {leaf.menuName}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  return (
    <LnbPanel title="전체메뉴" onClose={onClose}>
      <Input
        className="lnb-search"
        placeholder="메뉴검색"
        allowClear
        suffix={<SearchOutlined />}
        value={keyword}
        // 제어 컴포넌트: 입력값을 state로 관리하고 onChange에서 state를 갱신한다.
        onChange={(e) => setKeyword(e.target.value)}
        autoFocus
      />
      {tree.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="검색 결과가 없습니다." />
      ) : (
        <Collapse
          className="lnb-accordion"
          accordion={!searching}
          expandIconPlacement="end"
          // 검색 중에는 모두 펼치고, 아니면 하나만 펼친다.
          activeKey={searching ? tree.map((r) => r.menuId) : openRootId}
          onChange={(keys) => {
            if (!searching) setOpenRootId(keys[0]);
          }}
          items={tree.map((root) => ({
            key: root.menuId,
            label: root.menuName,
            children: root.children?.map(renderGroup),
          }))}
        />
      )}
    </LnbPanel>
  );
}
