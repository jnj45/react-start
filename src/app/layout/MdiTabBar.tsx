/**
 * MDI 탭 바: [홈] [«] [탭1 ×][탭2 ×]...  [»] [전체 메뉴 닫기] [열린 메뉴 저장]
 * - 홈: 기본 화면(구매요청등록)을 연다.
 * - « »: 탭이 많아 넘칠 때 좌우로 스크롤
 * - 전체 메뉴 닫기: 열린 탭을 모두 닫는다 (확인 창 표시)
 * - 열린 메뉴 저장: 지금 열린 탭들을 브라우저에 저장 → 다음 로그인 시 자동으로 열림
 */
import { useEffect, useRef } from 'react';
import { App, Tooltip } from 'antd';
import {
  CloseOutlined,
  CloseSquareOutlined,
  HomeOutlined,
  LeftOutlined,
  RightOutlined,
  SaveOutlined,
} from '@ant-design/icons';
import { useMdi } from '../menu/useMdi';
import { DEFAULT_MENU_ID } from '../menu/tabStore';

export function MdiTabBar() {
  const { index, openIds, activeId, openMenu, closeTab, closeAll, saveOpenTabs } = useMdi();
  const { modal } = App.useApp();
  const scrollRef = useRef<HTMLDivElement>(null);

  // 활성 탭이 바뀌면 그 탭이 보이도록 스크롤 (DOM을 직접 다루는 작업이므로 useEffect에서 수행)
  useEffect(() => {
    scrollRef.current?.querySelector('.mdi-tab.is-active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [activeId]);

  const scrollBy = (delta: number) => scrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' });

  const confirmCloseAll = () => {
    if (openIds.length === 0) return;
    modal.confirm({
      title: '전체 메뉴 닫기',
      content: `열린 메뉴 ${openIds.length}개를 모두 닫을까요? 입력 중인 내용은 사라집니다.`,
      okText: '모두 닫기',
      cancelText: '취소',
      onOk: closeAll,
    });
  };

  return (
    <div className="mdi-bar">
      <Tooltip title="홈 (구매요청등록)">
        <button type="button" className="mdi-icon mdi-home" aria-label="홈" onClick={() => openMenu(DEFAULT_MENU_ID)}>
          <HomeOutlined />
        </button>
      </Tooltip>
      <button type="button" className="mdi-icon" aria-label="탭 왼쪽으로 스크롤" onClick={() => scrollBy(-240)}>
        <LeftOutlined />
      </button>

      <div className="mdi-tabs" ref={scrollRef} role="tablist">
        {openIds.map((id) => {
          const leaf = index?.byId.get(id);
          if (!leaf) return null; // 렌더링할 것이 없으면 null을 반환한다
          const active = id === activeId;
          return (
            <div key={id} className={`mdi-tab${active ? ' is-active' : ''}`} role="tab" aria-selected={active}>
              <button type="button" className="mdi-tab-title" onClick={() => openMenu(id)}>
                {leaf.menuName}
              </button>
              <button
                type="button"
                className="mdi-tab-close"
                aria-label={`${leaf.menuName} 닫기`}
                onClick={() => closeTab(id)}
              >
                <CloseOutlined />
              </button>
            </div>
          );
        })}
      </div>

      <button type="button" className="mdi-icon" aria-label="탭 오른쪽으로 스크롤" onClick={() => scrollBy(240)}>
        <RightOutlined />
      </button>
      <Tooltip title="전체 메뉴 닫기">
        <button type="button" className="mdi-icon" aria-label="전체 메뉴 닫기" onClick={confirmCloseAll}>
          <CloseSquareOutlined />
        </button>
      </Tooltip>
      <Tooltip title="열린 메뉴 저장 (다음 로그인 시 자동으로 열림)">
        <button type="button" className="mdi-icon" aria-label="열린 메뉴 저장" onClick={saveOpenTabs}>
          <SaveOutlined />
        </button>
      </Tooltip>
    </div>
  );
}
