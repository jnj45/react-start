/**
 * 업무 화면 공통 제목 줄: [화면명 ☆] [위치 경로] [?]            [실행 버튼들]
 *
 * - 화면명·위치 경로는 현재 탭의 메뉴 정보(useCurrentMenu)에서 자동으로 가져온다.
 * - ☆ 클릭으로 즐겨찾기 등록/해제를 토글한다. 등록된 메뉴는 노란 별로 표시.
 * - 실행 버튼(신규등록, 조회 등)은 화면마다 다르므로 actions prop으로 받는다.
 *
 * 사용 예) <PageHeader actions={<Button type="primary">신규등록</Button>} />
 */
import type { ReactNode } from 'react';
import { Breadcrumb, Space, Tooltip } from 'antd';
import { HomeOutlined, QuestionCircleOutlined, StarFilled, StarOutlined } from '@ant-design/icons';
import { useCurrentMenu } from '../menu/screenContext';
import { useFavorites, useToggleFavorite } from '../menu/api';
import '../../shared/page/page.css';

export function PageHeader({ actions }: { actions?: ReactNode }) {
  const menu = useCurrentMenu();
  const { data: favorites = [] } = useFavorites();
  const toggleFavorite = useToggleFavorite();
  const isFavorite = favorites.includes(menu.menuId);

  return (
    <div className="page-header">
      <div className="page-header-left">
        <h2 className="page-title">{menu.menuName}</h2>
        <Tooltip title={isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}>
          {/* 아이콘만 있는 버튼에는 aria-label로 스크린리더용 이름을 붙인다 */}
          <button
            type="button"
            className={`favorite-toggle${isFavorite ? ' is-favorite' : ''}`}
            aria-label={isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
            aria-pressed={isFavorite}
            onClick={() => toggleFavorite.mutate({ menuId: menu.menuId, favorite: !isFavorite })}
          >
            {isFavorite ? <StarFilled /> : <StarOutlined />}
          </button>
        </Tooltip>
        {/* Breadcrumb items: 배열.map으로 메뉴명 목록을 { title } 객체 목록으로 변환 */}
        <Breadcrumb
          className="page-breadcrumb"
          items={[{ title: <HomeOutlined /> }, ...menu.breadcrumb.map((name) => ({ title: name }))]}
        />
        <QuestionCircleOutlined className="page-help" aria-label="도움말" />
      </div>
      {actions && <Space size={6}>{actions}</Space>}
    </div>
  );
}
