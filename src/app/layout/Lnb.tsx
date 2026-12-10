/**
 * LNB(왼쪽 아이콘 바): 전체메뉴 및 검색 / 전체메뉴 맵 / 즐겨찾기
 * - 전체메뉴·즐겨찾기는 아이콘 바 옆에 패널로 펼쳐진다. 같은 아이콘을 다시 누르거나 바깥을 누르면 닫힌다.
 * - 전체메뉴 맵은 큰 창(Modal)으로 열린다.
 */
import { useState } from 'react';
import { Tooltip } from 'antd';
import { AppstoreOutlined, ProfileOutlined, StarOutlined } from '@ant-design/icons';
import { AllMenuPanel } from './AllMenuPanel';
import { FavoritePanel } from './FavoritePanel';
import { MenuMapModal } from './MenuMapModal';

// 유니온 타입으로 가능한 패널 종류를 제한한다.
type PanelType = 'all' | 'favorite' | null;

export function Lnb() {
  const [panel, setPanel] = useState<PanelType>(null);
  const [menuMapOpen, setMenuMapOpen] = useState(false);

  const togglePanel = (type: Exclude<PanelType, null>) => setPanel((prev) => (prev === type ? null : type));
  const closePanel = () => setPanel(null);

  // 아이콘 버튼 목록을 배열로 정의하고 map으로 그린다 (같은 모양의 JSX 반복을 줄이는 방법).
  const buttons = [
    {
      key: 'all',
      label: '전체메뉴 및 검색',
      icon: <AppstoreOutlined />,
      active: panel === 'all',
      onClick: () => togglePanel('all'),
    },
    {
      key: 'map',
      label: '전체메뉴 맵',
      icon: <ProfileOutlined />,
      active: menuMapOpen,
      onClick: () => {
        closePanel();
        setMenuMapOpen(true);
      },
    },
    {
      key: 'favorite',
      label: '즐겨찾기',
      icon: <StarOutlined />,
      active: panel === 'favorite',
      onClick: () => togglePanel('favorite'),
    },
  ];

  return (
    <>
      <nav className="app-lnb" aria-label="보조 메뉴">
        {buttons.map((b) => (
          <Tooltip key={b.key} title={b.label} placement="right">
            <button
              type="button"
              className={`lnb-icon${b.active ? ' is-active' : ''}`}
              aria-label={b.label}
              aria-pressed={b.active}
              onClick={b.onClick}
            >
              {b.icon}
            </button>
          </Tooltip>
        ))}
      </nav>

      {/* 패널이 열려 있을 때만 그린다. 뒤의 반투명 배경을 누르면 닫힌다. */}
      {panel && <div className="lnb-backdrop" onClick={closePanel} />}
      {panel === 'all' && <AllMenuPanel onClose={closePanel} />}
      {panel === 'favorite' && <FavoritePanel onClose={closePanel} />}

      <MenuMapModal open={menuMapOpen} onClose={() => setMenuMapOpen(false)} />
    </>
  );
}
