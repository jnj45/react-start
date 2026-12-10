/**
 * MDI 본문: 열린 탭의 화면을 "모두" 렌더링하고, 활성 탭만 보이게 한다.
 *
 * [탭 이동 시 화면 상태 유지 원리]
 * - React는 컴포넌트가 화면 트리에서 빠지면(언마운트) 그 안의 state를 버린다.
 * - 그래서 비활성 탭도 트리에 남겨 두고 hidden 속성(display: none)으로 숨기기만 한다.
 *   → 다른 탭에 다녀와도 입력값·선택 행·스크롤이 그대로 남는다. 탭을 닫으면 그때 state가 사라진다.
 */
import { Suspense } from 'react';
import { Empty, Spin } from 'antd';
import { ScreenContext } from '../menu/screenContext';
import { useMdi } from '../menu/useMdi';
import { screens } from '../screens';
import { ComingSoonPage } from '../page/ComingSoonPage';

export function MdiContent() {
  const { index, openIds, activeId } = useMdi();

  if (openIds.length === 0) {
    return (
      <Empty className="mdi-empty" description="열린 메뉴가 없습니다. 상단 메뉴나 왼쪽 전체메뉴에서 화면을 여세요." />
    );
  }

  return (
    <>
      {openIds.map((id) => {
        const leaf = index?.byId.get(id);
        if (!leaf) return null;
        const Screen = screens[id] ?? ComingSoonPage;
        return (
          <section key={id} className="mdi-pane" hidden={id !== activeId} aria-label={leaf.menuName}>
            {/* React 19부터 <Context value={...}>로 바로 Provider처럼 쓸 수 있다 */}
            <ScreenContext value={leaf}>
              <Suspense fallback={<Spin style={{ display: 'block', marginTop: 80 }} />}>
                <Screen />
              </Suspense>
            </ScreenContext>
          </section>
        );
      })}
    </>
  );
}
