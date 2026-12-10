/**
 * 그리드 개인화 Hook: 사용자별 열 너비·표시여부·순서를 서버에 저장하고, 그리드를 만들 때 다시 적용한다.
 * StdGrid 내부 전용 (업무 화면은 StdGrid에 gridId만 넘기면 된다).
 *
 * 동작
 *   - 적용: 반환하는 initialLayout을 RealGridReact의 layout prop으로 넘기면, 그리드가 만들어질 때
 *          realgrid-react가 setColumnLayout 한다. 이 값은 처음 한 번만 계산하므로(아래 useState)
 *          조회로 rows가 바뀌어도 다시 적용되지 않아 사용자가 바꾼 배치가 유지된다.
 *   - 저장: 마우스로 너비·순서를 바꾸거나, 헤더 우클릭 메뉴로 열을 숨기면 0.5초 뒤 자동 저장
 *          (연속으로 바꾸면 마지막 한 번만 저장 = 디바운스. 화면을 닫으면 대기 중인 저장을 바로 보냄)
 *   - 초기화: 헤더 우클릭 > '열 설정 초기화' → 서버 설정 삭제 + 코드의 기본 배치로 복원
 *
 * [커스텀 Hook] 이름이 use로 시작하는 함수로, 다른 Hook(useState, useEffect, useQuery...)을 묶어 재사용한다.
 *   Hook 규칙(최상위에서만 호출)은 LoginPage.tsx 상단 참고.
 */
import { useEffect, useRef, useState } from 'react';
import { App } from 'antd';
import { MenuItemType, type ClickData, type GridBase, type PopupMenu, type PopupMenuItem } from 'realgrid';
import { useGridSettings, useSaveGridSettings } from './api';
import {
  buildLayout,
  builtToLayoutSetting,
  toLayoutSetting,
  type GridLayoutSetting,
  type RealGridLayoutItem,
  type StdLayoutItem,
} from './gridLayout';

/** 연속 변경을 모아서 저장할 대기 시간(ms) */
const SAVE_DELAY = 500;

type ColumnInfo = { name: string; header: string; width?: number };
type MenuTag = { action: 'hide' | 'toggle'; column: string } | { action: 'reset' };
/** 그리드에 적용할 배치와, 그 배치를 저장 형식으로 바꾼 JSON(변경 여부 비교용) */
type AppliedLayout = { items: RealGridLayoutItem[]; json: string };

type Options<T> = {
  gridId: string;
  columns: ColumnInfo[];
  layout: StdLayoutItem<T>[] | undefined;
  /** 그리드 생성 전에 기다려야 하는 다른 조회(공통코드)가 진행 중인지 */
  codesPending: boolean;
};

function toApplied(items: RealGridLayoutItem[]): AppliedLayout {
  return { items, json: JSON.stringify(builtToLayoutSetting(items)) };
}

export function useGridPersonalization<T>({ gridId, columns, layout, codesPending }: Options<T>) {
  const { message } = App.useApp();
  const { data: settings, isPending } = useGridSettings(gridId);
  const { mutate: saveSettings } = useSaveGridSettings(gridId);
  // 공통코드와 개인화 설정을 모두 받은 뒤에 그리드를 만든다 (StdGrid가 이 값으로 그리드/로딩 표시를 결정)
  const ready = !codesPending && !isPending;

  // [렌더링 중 state 설정] 준비가 끝난 첫 렌더링에서 한 번만 배치를 계산해 state에 고정한다.
  // React는 렌더링 중 setState를 만나면 화면에 그리기 전에 즉시 다시 렌더링하므로, 그리드는 처음부터 이 배치로 만들어진다.
  // (useEffect로 계산하면 "기본 배치로 그렸다가 바꾸는" 깜빡임이 생긴다)
  const [initial, setInitial] = useState<AppliedLayout>();
  if (ready && !initial) setInitial(toApplied(buildLayout(columns, layout, settings?.layout)));

  // 이벤트 함수에서 쓰는 값들을 한 객체(ref)에 모아 둔다. ref 값은 바뀌어도 다시 렌더링되지 않는다.
  const state = useRef({
    columns,
    layout,
    saveSettings,
    /** 서버에 저장된 것과 같은 배치(JSON). 빈 문자열 = 아직 그리드에 적용 전 (이때의 변경 이벤트는 무시) */
    savedJson: '',
    /** 저장 대기 중인 배치 */
    pending: null as GridLayoutSetting[] | null,
    /** 마지막으로 변경 이벤트를 보낸 그리드 (저장 시점에 배치를 다시 읽기 위해) */
    grid: null as GridBase | null,
    timer: undefined as number | undefined,
  });
  useEffect(() => {
    Object.assign(state.current, { columns, layout, saveSettings });
  });
  // 그리드에 적용한 배치를 "현재 서버 값"으로 기록 (이후 변경 여부 비교 기준)
  useEffect(() => {
    if (initial) state.current.savedJson = initial.json;
  }, [initial]);

  /**
   * 대기 중인 배치를 서버로 보낸다 (서버 값과 같으면 보내지 않음).
   * readGrid: 그리드에서 배치를 다시 읽을지. 변경 이벤트는 그리드를 만드는 도중에도 오기 때문에
   * 이벤트 시점 값은 덜 만들어진 배치일 수 있다 → 0.5초 뒤 저장할 때 다시 읽는다.
   * 화면을 닫을 때는 그리드가 이미 없으므로 이벤트 시점 값을 그대로 쓴다.
   */
  const flush = (readGrid: boolean) => {
    const s = state.current;
    clearTimeout(s.timer);
    if (readGrid && s.pending && s.grid) {
      try {
        const latest = toLayoutSetting(s.grid.saveColumnLayout());
        if (latest.length) s.pending = latest;
      } catch {
        // 그리드가 이미 없어진 경우 (개발 모드 StrictMode의 재생성 등): 이벤트 시점 값 사용
      }
    }
    const json = s.pending && JSON.stringify(s.pending);
    if (s.pending && json !== s.savedJson) {
      s.saveSettings(s.pending);
      s.savedJson = json!; // !: 위 조건에서 null이 아님을 확인했으므로 타입 단언
    }
    s.pending = null;
  };

  /** 현재 그리드 배치를 읽어 저장 예약 */
  const captureChange = (grid: GridBase) => {
    const s = state.current;
    if (!s.savedJson) return; // 그리드 생성 중(배치 적용 중)에 발생한 이벤트
    s.grid = grid;
    s.pending = toLayoutSetting(grid.saveColumnLayout());
    clearTimeout(s.timer);
    s.timer = window.setTimeout(() => flush(true), SAVE_DELAY);
  };

  // 화면(탭·팝업)을 닫을 때 저장 대기 중인 변경이 있으면 바로 저장한다.
  // cleanup 시점에는 그리드가 이미 없을 수 있으므로 그리드를 읽지 않고 pending 값만 보낸다.
  useEffect(() => () => flush(false), []);

  // 열 표시여부는 열(column)이 아니라 배치(layout) 항목의 visible로 읽고 바꾼다 (saveColumnLayout이 이 값을 돌려줌)
  const isVisible = (grid: GridBase, name: string) => grid.layoutByColumn(name)?.visible ?? false;

  /** 헤더 우클릭 메뉴 만들기 (열 숨기기 / 열 표시·숨김 체크 목록 / 초기화) */
  const buildMenu = (grid: GridBase, clickedColumn: string | undefined): (PopupMenu | PopupMenuItem)[] => {
    const cols = state.current.columns;
    // 마지막 남은 열은 숨기지 못하게 한다 (모두 숨기면 헤더가 없어 다시 켤 메뉴를 열 수 없음)
    const canHide = cols.filter((c) => isVisible(grid, c.name)).length > 1;
    const target = cols.find((c) => c.name === clickedColumn);
    const tag = (t: MenuTag) => t;

    return [
      {
        label: target ? `'${target.header}' 열 숨기기` : '열 숨기기',
        enabled: !!target && canHide,
        tag: target && tag({ action: 'hide', column: target.name }),
      },
      {
        label: '열 표시/숨김',
        children: cols.map((c) => ({
          label: c.header,
          type: MenuItemType.CHECK,
          checked: isVisible(grid, c.name),
          enabled: !isVisible(grid, c.name) || canHide,
          tag: tag({ action: 'toggle', column: c.name }),
        })),
      },
      { label: '-' }, // 구분선
      { label: '열 설정 초기화', tag: tag({ action: 'reset' }) },
    ];
  };

  /** RealGridReact에 펼쳐서 넘길 이벤트 핸들러들 */
  const gridEvents = {
    // 사용자가 너비(displayWidth)·순서(displayIndex)·표시여부(visible)를 바꾸면 호출된다
    onLayoutPropertyChanged: (grid: GridBase) => captureChange(grid),
    onColumnPropertyChanged: (grid: GridBase) => captureChange(grid),

    // 우클릭 직전에 호출. 헤더에서만 메뉴를 띄운다 (false를 반환하면 메뉴가 뜨지 않음)
    onContextMenuPopup: (grid: GridBase, _x: number, _y: number, click: ClickData) => {
      if (click.cellType !== 'header') return false;
      grid.setContextMenu(buildMenu(grid, click.column));
      return true;
    },

    onContextMenuItemClicked: (grid: GridBase, item: PopupMenuItem) => {
      const tag = item.tag as MenuTag | undefined;
      if (!tag) return;
      if (tag.action === 'reset') {
        const s = state.current;
        const defaults = toApplied(buildLayout(s.columns, s.layout, null));
        clearTimeout(s.timer);
        s.pending = null;
        s.savedJson = defaults.json;
        grid.setColumnLayout(defaults.items);
        setInitial(defaults); // layout prop도 기본 배치로 맞춰 둔다
        s.saveSettings(null, { onSuccess: () => message.success('열 설정을 초기화했습니다.') });
        return;
      }
      const target = grid.layoutByColumn(tag.column);
      if (target) target.visible = tag.action === 'toggle' ? !target.visible : false;
      captureChange(grid);
    },
  };

  return { ready, initialLayout: initial?.items, gridEvents };
}
