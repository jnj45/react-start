/**
 * LNB '즐겨찾기' 패널: 즐겨찾기한 메뉴 목록. 클릭하면 열고, 노란 별을 누르면 해제한다.
 * 즐겨찾기 등록은 각 화면 제목 옆 ☆에서 한다 (app/page/PageHeader.tsx).
 */
import { Empty, Tooltip } from 'antd';
import { StarFilled } from '@ant-design/icons';
import { useFavorites, useToggleFavorite } from '../menu/api';
import { useMdi } from '../menu/useMdi';
import type { MenuLeaf } from '../menu/types';
import { LnbPanel } from './LnbPanel';

export function FavoritePanel({ onClose }: { onClose: () => void }) {
  const { index, openMenu } = useMdi();
  const { data: favoriteIds = [] } = useFavorites();
  const toggleFavorite = useToggleFavorite();

  // menuId 목록 → 메뉴 정보 목록. 권한이 없어진 메뉴는 제외한다.
  // 타입 가드 `(m): m is MenuLeaf`: filter 결과에서 undefined가 빠졌다는 것을 TypeScript에 알려준다.
  const favorites = favoriteIds.map((id) => index?.byId.get(id)).filter((m): m is MenuLeaf => !!m);

  return (
    <LnbPanel title="즐겨찾기" onClose={onClose}>
      {favorites.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="즐겨찾기한 메뉴가 없습니다. 화면 제목 옆 ☆를 눌러 추가하세요."
        />
      ) : (
        <ul className="favorite-list">
          {favorites.map((menu) => (
            <li key={menu.menuId} className="favorite-item">
              <button
                type="button"
                className="favorite-link"
                onClick={() => {
                  openMenu(menu.menuId);
                  onClose();
                }}
              >
                <span className="favorite-name">{menu.menuName}</span>
                <span className="favorite-path">{menu.breadcrumb.slice(0, -1).join(' > ')}</span>
              </button>
              <Tooltip title="즐겨찾기 해제">
                <button
                  type="button"
                  className="favorite-toggle is-favorite"
                  aria-label={`${menu.menuName} 즐겨찾기 해제`}
                  onClick={() => toggleFavorite.mutate({ menuId: menu.menuId, favorite: false })}
                >
                  <StarFilled />
                </button>
              </Tooltip>
            </li>
          ))}
        </ul>
      )}
    </LnbPanel>
  );
}
