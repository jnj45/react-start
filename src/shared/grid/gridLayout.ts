/**
 * 그리드 열 배치(그룹 헤더) 정의와 사용자 개인화 설정 변환 로직 (React와 무관한 순수 함수 모음)
 *
 * 흐름
 *   1. 화면 코드: columns(열 정의) + layout(그룹 헤더, 선택)  → "기본 배치"
 *   2. 서버: 사용자가 바꾼 너비·숨김·순서 (GridLayoutSetting[])
 *   3. buildLayout(1, 2) → RealGrid setColumnLayout()에 넣을 배치
 *   4. 사용자가 바꾸면 gridView.saveColumnLayout() → toLayoutSetting() → 서버에 저장
 *
 * 저장된 설정을 그대로 쓰지 않고 "기본 배치에 덮어쓰는" 이유:
 *   개발자가 나중에 열을 추가·삭제하거나 그룹 제목을 바꿔도, 예전에 저장한 사용자 설정 때문에
 *   새 열이 안 보이거나 지운 열 때문에 오류가 나지 않게 하기 위함.
 */
import { ColumnLayoutDirection, type CellLayoutColumnItem, type CellLayoutGroupItem, type LayoutInfo } from 'realgrid';

/** 열 너비를 지정하지 않았을 때의 기본값 */
export const DEFAULT_COLUMN_WIDTH = 100;

/**
 * 그룹 헤더(헤더를 두 줄 이상으로 묶기). items에는 열 이름 또는 하위 그룹을 넣는다 (그룹 안에 그룹 → 3단 이상).
 * 예) { name: 'qtyGroup', header: '수량', items: ['reqQty', 'orderQty'] }
 *   ┌──── 수량 ────┐
 *   │요청수량│발주수량│
 */
export type StdColumnGroup<T> = {
  /** 그룹 고유 이름 (열 이름과 겹치면 안 됨). 개인화 설정도 이 이름으로 저장되므로 함부로 바꾸지 않는다 */
  name: string;
  header: string;
  items: StdLayoutItem<T>[];
};
/** layout 배열의 한 칸: 열 이름(문자열) 또는 그룹 */
export type StdLayoutItem<T> = (keyof T & string) | StdColumnGroup<T>;

/**
 * 서버에 저장하는 사용자별 열 설정. 배열 순서 = 화면 표시 순서.
 * [유니온 타입] A | B : 둘 중 하나의 모양. 'column' in 값 으로 어느 쪽인지 구분한다.
 */
export type GridLayoutSetting =
  { column: string; width: number; visible: boolean } | { group: string; items: GridLayoutSetting[] };

/** buildLayout이 필요로 하는 열 정보 (StdColumn의 일부) */
type ColumnInfo = { name: string; width?: number };

export type RealGridLayoutItem = CellLayoutColumnItem | CellLayoutGroupItem;

const keyOfCode = (item: string | { name: string }) => (typeof item === 'string' ? item : `group:${item.name}`);
const keyOfSaved = (s: GridLayoutSetting) => ('column' in s ? s.column : `group:${s.group}`);

/**
 * 기본 배치(columns + layout)에 사용자 설정(saved)을 덮어써서 RealGrid 레이아웃을 만든다.
 * saved가 없으면 기본 배치 그대로. (설정 초기화 때도 saved 없이 호출)
 */
export function buildLayout<T>(
  columns: ColumnInfo[],
  layout: StdLayoutItem<T>[] | undefined,
  saved: GridLayoutSetting[] | null | undefined,
): RealGridLayoutItem[] {
  const widthOf = new Map(columns.map((c) => [c.name, c.width ?? DEFAULT_COLUMN_WIDTH]));
  // layout이 없으면 columns 순서대로 한 줄 헤더
  const codeItems: StdLayoutItem<T>[] = layout ?? columns.map((c) => c.name as keyof T & string);

  // 같은 단계(최상위 또는 한 그룹 안)의 항목끼리 순서를 맞추고, 하위 그룹은 재귀로 처리한다.
  function mergeLevel(items: StdLayoutItem<T>[], savedItems: GridLayoutSetting[]): RealGridLayoutItem[] {
    const savedMap = new Map(savedItems.map((s, index) => [keyOfSaved(s), { s, index }]));

    // 정렬 기준: 저장된 순서(anchor). 저장에 없는 항목(새로 추가된 열)은 코드상 바로 앞 항목 뒤에 둔다.
    let anchor = -1;
    const ordered = items
      .map((item, codeIndex) => {
        const hit = savedMap.get(keyOfCode(item));
        if (hit) anchor = hit.index;
        return { item, saved: hit?.s, anchor, sub: hit ? 0 : codeIndex + 1 };
      })
      .sort((a, b) => a.anchor - b.anchor || a.sub - b.sub);

    return ordered.map(({ item, saved: s }) => {
      if (typeof item === 'string') {
        const col = s && 'column' in s ? s : undefined;
        return { column: item, width: col?.width ?? widthOf.get(item), visible: col?.visible ?? true };
      }
      const group = s && 'group' in s ? s : undefined;
      return {
        name: item.name,
        direction: ColumnLayoutDirection.HORIZONTAL, // 하위 열을 가로로 나란히 배치
        header: { text: item.header }, // 그룹 제목은 항상 코드 기준 (저장하지 않음)
        items: mergeLevel(item.items, group?.items ?? []),
      };
    });
  }

  return mergeLevel(codeItems, saved ?? []);
}

/** buildLayout 결과를 저장 형식으로 (그리드에 적용될 배치와 서버 값을 비교할 때 사용) */
export function builtToLayoutSetting(items: RealGridLayoutItem[]): GridLayoutSetting[] {
  return items.map((item) =>
    'column' in item
      ? { column: String(item.column), width: item.width ?? DEFAULT_COLUMN_WIDTH, visible: item.visible ?? true }
      : { group: item.name ?? '', items: builtToLayoutSetting((item.items ?? []) as RealGridLayoutItem[]) },
  );
}

/** gridView.saveColumnLayout() 결과에서 저장에 필요한 값(열 이름·너비·표시여부, 그룹 순서)만 뽑는다 */
export function toLayoutSetting(infos: LayoutInfo[]): GridLayoutSetting[] {
  return infos.map((info) =>
    'items' in info
      ? { group: info.name, items: toLayoutSetting(info.items) }
      : { column: info.column, width: info.width, visible: info.visible },
  );
}
