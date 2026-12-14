/**
 * 표준 그리드 컴포넌트 (RealGrid2 래퍼)
 *
 * [규칙] 업무 화면은 realgrid / realgrid-react를 직접 import하지 않고 이 컴포넌트만 사용한다 (CLAUDE.md).
 *   realgrid-react가 1.0 미만이라 API가 바뀔 수 있으므로, 바뀌어도 이 파일만 고치면 되게 하기 위함.
 *
 * 사용 예)
 *   const columns: StdColumn<PurchaseRequest>[] = [{ name: 'prNo', header: '구매요청번호', width: 110, link: true }];
 *   const layout: StdLayoutItem<PurchaseRequest>[] = ['prNo', { name: 'g1', header: '요청자', items: ['reqDept', 'reqUser'] }];
 *   <StdGrid gridId="purchase.request.register.list" columns={columns} layout={layout} rows={data} fixedColCount={2}
 *            onCurrentRowChange={(row) => ...} onLinkClick={(row, column) => ...} />
 *
 * [개인화] 사용자가 바꾼 열 너비·순서(마우스 드래그)와 숨김(헤더 우클릭 메뉴)을 gridId별로 서버에 저장하고,
 *   그리드를 다시 열 때 적용한다. 동작 상세는 useGridPersonalization.ts 참고.
 *
 * [라이선스] .env.local에 VITE_REALGRID_LICENSE=발급키 를 넣어야 그리드가 표시된다.
 *   (.env.local은 개인 PC 전용 파일로 git에 올리지 않는다)
 *
 * [편집 그리드] 열에 editable: true를 주고 onRowsChange를 넘기면 셀을 입력할 수 있다.
 *   - 행 데이터의 주인은 부모 화면의 state다. 셀을 고치면 onRowsChange(새 행 배열)로 알려 주고,
 *     부모는 그 배열을 그대로 state에 넣는다 → 다시 rows로 내려와도 그리드를 새로 그리지 않는다(입력 위치 유지).
 *   - 부모가 행을 추가·삭제해 "다른" 배열을 내려 주면 그때만 그리드 데이터를 교체한다.
 *   - 체크된 행 조회, 입력 중인 셀 확정, 셀 이동은 ref로 받은 StdGridHandle을 사용한다.
 *     예) const gridRef = useRef<StdGridHandle<Row>>(null);  <StdGrid ref={gridRef} ... />
 *         gridRef.current?.getCheckedRows()
 *   - 행마다 입력 가능 여부가 다르면 editable에 함수를 준다. 예) editable: (row) => row.isNew (신규 행만 입력)
 *   - 체크박스를 일부 행만 허용하려면 isRowCheckable을 준다. 예) isRowCheckable={(row) => row.isNew}
 *   - 콤보 열(codeGroup / options)도 editable이면 드롭다운으로 고를 수 있다
 *   예시: features/purchase/request/PurchaseRequestPopup.tsx (등록 모드의 구매요청품목)
 *         features/system/message/MessageList.tsx (신규 행·기존 행의 입력 가능 열이 다른 그리드)
 *
 * [엑셀다운로드] StdGridHandle.exportExcel(파일명)이 그리드에 "보이는 그대로" xlsx로 내려받는다.
 *   업무 화면은 직접 부르지 않고 공통 버튼 app/page/ExcelDownloadButton.tsx를 SectionHeader extra에 둔다.
 */
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import RealGrid, { ValueType, type CellStyleCallback, type DataValues, type GridView } from 'realgrid';
import { RealGridReact, RGDataColumn } from 'realgrid-react';
import { Alert, Spin } from 'antd';
import { useCodeGroups } from '../api/codes';
import { DEFAULT_COLUMN_WIDTH, type StdLayoutItem } from './gridLayout';
import { useGridPersonalization } from './useGridPersonalization';
import 'realgrid/dist/realgrid-style.css';
import './grid.css';

const LICENSE_KEY = import.meta.env.VITE_REALGRID_LICENSE;
// 모듈이 처음 로드될 때 한 번만 실행된다 (컴포넌트 함수 밖에 있으므로 렌더링마다 실행되지 않음).
if (LICENSE_KEY) RealGrid.setLicenseKey(LICENSE_KEY);

/** 그리드 열 정의. T는 행 데이터 타입이며, name은 T의 필드명만 허용된다(keyof T). */
export type StdColumn<T> = {
  name: keyof T & string;
  header: string;
  width?: number;
  align?: 'left' | 'center' | 'right';
  type?: 'text' | 'number';
  /** 링크처럼 밑줄로 표시. 클릭하면 StdGrid의 onLinkClick이 호출된다 */
  link?: boolean;
  /**
   * 공통코드 콤보박스 열. 지정하면 셀 값(코드)을 코드명으로 표시한다. 예) 'RECEIVED' → '접수'
   * 사용여부와 관계없이 전체 코드를 조회한다 (사용 중지된 코드를 가진 옛 데이터도 이름이 보이도록).
   * 기본은 표시 전용이고, editable을 함께 주면 사용 중(Y)인 코드 중에서 고를 수 있다.
   */
  codeGroup?: string;
  /**
   * 고정 목록 콤보박스 열 (공통코드가 아닌 값). 셀 값(value)을 표시 이름(label)으로 보여 준다.
   * 예) options: [{ value: 'Y', label: '사용' }, { value: 'N', label: '미사용' }]
   */
  options?: StdOption[];
  /**
   * 셀 입력 가능 (onRowsChange와 함께 사용). 입력 가능한 셀은 배경색으로 구분된다.
   * 함수를 주면 행마다 판단한다. 예) (row) => row.messageId === null → 신규 행만 입력 가능
   */
  editable?: boolean | ((row: T) => boolean);
  /** 헤더에 필수 표시(*). 표시만 하며 검증은 Zod 스키마로 한다 */
  required?: boolean;
};

/** 고정 목록 콤보의 항목 (StdColumn.options) */
export type StdOption = { value: string; label: string };

/** ref로 그리드에 직접 명령할 때 쓰는 함수들 (아래 useImperativeHandle로 제공) */
export type StdGridHandle<T> = {
  /** 체크박스로 선택한 행들 (checkBar 사용 시) */
  getCheckedRows: () => T[];
  /**
   * 입력 중인 셀 값을 확정하고 최신 행 배열을 돌려준다.
   * 저장·행 추가·삭제 전에 호출한다 (입력칸에 커서가 있는 채로 버튼을 눌러도 입력값이 빠지지 않도록).
   * state 갱신은 다음 렌더링에 반영되므로, 이번 클릭 처리에서는 반환값을 사용한다.
   */
  commit: () => T[];
  /** 지정한 행·열의 셀로 이동 (검증 오류 위치 안내용). rowIndex는 rows 배열의 순번 */
  focusCell: (rowIndex: number, column: string) => void;
  /**
   * 화면에 보이는 그대로 엑셀(xlsx)로 내려받는다. 파일 저장까지 끝나면 true.
   * 행이 없거나 그리드가 아직 만들어지지 않았으면 내려받지 않고 false.
   * 보통은 공통 버튼 ExcelDownloadButton(app/page)을 쓴다.
   */
  exportExcel: (fileName: string) => Promise<boolean>;
};

// 그룹 헤더 타입은 gridLayout.ts에 정의. 업무 화면이 StdGrid에서 한 번에 import할 수 있게 다시 내보낸다.
export type { StdColumnGroup, StdLayoutItem } from './gridLayout';

type StdGridProps<T> = {
  /**
   * 개인화 설정 저장 키. 앱 전체에서 고유해야 한다. 규칙: '<menuId>.<그리드 이름>'
   * 예) 'purchase.request.register.list'. 바꾸면 사용자들이 저장한 설정이 사라지므로 정한 뒤에는 바꾸지 않는다.
   */
  gridId: string;
  columns: StdColumn<T>[];
  /**
   * 열 배치·그룹 헤더. 지정하지 않으면 columns 순서대로 한 줄 헤더.
   * [주의] 지정하면 layout에 넣은 열만 표시된다 → 그룹에 속하지 않는 열도 이름(문자열)으로 순서대로 나열할 것.
   * [주의] 렌더링마다 새 배열을 만들지 않도록 컴포넌트 밖 상수로 선언한다 (columns와 동일).
   */
  layout?: StdLayoutItem<T>[];
  rows: T[];
  height?: number;
  /** 왼쪽부터 고정할 열 개수 (가로 스크롤해도 움직이지 않음) */
  fixedColCount?: number;
  /** 행 앞에 체크박스 열 표시 */
  checkBar?: boolean;
  /** checkBar 사용 시 체크할 수 있는 행인지. 지정하지 않으면 모든 행을 체크할 수 있다 */
  isRowCheckable?: (row: T) => boolean;
  /** 현재 행(포커스된 행)이 바뀔 때 호출 */
  onCurrentRowChange?: (row: T | undefined) => void;
  /** link: true 인 열의 셀을 클릭했을 때 호출 (행 데이터, 열 이름) */
  onLinkClick?: (row: T, column: keyof T & string) => void;
  /** 편집 그리드: 셀 값을 고칠 때마다 바뀐 전체 행 배열을 전달. 부모는 이 배열을 state에 그대로 저장한다 */
  onRowsChange?: (rows: T[]) => void;
  /**
   * [React 19] ref도 일반 prop처럼 받을 수 있다 (forwardRef 불필요).
   * 부모가 넘긴 ref에 StdGridHandle을 연결한다.
   */
  ref?: Ref<StdGridHandle<T>>;
};

/** 열(셀)의 CSS 클래스: 정렬 + 링크 + 입력 가능(노란 배경) */
function columnStyleName<T>(col: StdColumn<T>, editable: boolean) {
  return [`rg-align-${col.align ?? 'center'}`, col.link ? 'rg-link' : '', editable ? 'rg-editable' : '']
    .join(' ')
    .trim();
}

export function StdGrid<T extends object>({
  gridId,
  columns,
  layout,
  rows,
  height = 300,
  fixedColCount = 0,
  checkBar = false,
  isRowCheckable,
  onCurrentRowChange,
  onLinkClick,
  onRowsChange,
  ref,
}: StdGridProps<T>) {
  // useRef로 DOM 요소나 컴포넌트 인스턴스를 참조할 수 있다. (ref={containerRef}로 연결)
  const containerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<RealGridReact>(null);

  // 그리드 이벤트 함수 안에서 항상 "최신" rows/열/콜백을 쓰기 위해 ref에 보관한다.
  // (렌더링 중에 ref를 바꾸면 안 되므로 useEffect에서 갱신)
  const latest = useRef({ rows, columns, isRowCheckable, onCurrentRowChange, onLinkClick, onRowsChange });
  useEffect(() => {
    latest.current = { rows, columns, isRowCheckable, onCurrentRowChange, onLinkClick, onRowsChange };
  });

  /** 체크할 수 있는 행인지 (isRowCheckable이 없으면 모두 가능) */
  const canCheck = (row: T | undefined) => !!row && (latest.current.isRowCheckable?.(row) ?? true);

  // [행별 입력 가능 여부] editable이 함수인 열은 RealGrid가 셀을 그릴 때마다 이 콜백으로 묻는다.
  //   반환한 editable·styleName이 그 셀에만 적용된다 (입력 불가 행은 노란 배경도 빠짐).
  //   useState(() => 함수): 처음 한 번만 만든 같은 함수를 계속 쓴다 → 렌더링마다 열 설정이 바뀌지 않음.
  //   안에서는 latest(ref)로 최신 열·행을 읽으므로 함수가 하나여도 항상 최신 값으로 판단한다.
  const [cellStyleCallback] = useState(() => {
    const callback: CellStyleCallback = (_grid, cell) => {
      const col = latest.current.columns.find((c) => c.name === cell.dataColumn?.name);
      if (typeof col?.editable !== 'function') return undefined;
      const row = latest.current.rows[cell.item?.dataRow ?? -1];
      const editable = !!row && col.editable(row);
      return { editable, styleName: columnStyleName(col, editable) };
    };
    return callback;
  });

  // [체크 가능 여부] RealGrid는 행마다 체크 가능 상태를 저장해 두므로, 행이 바뀔 때마다 다시 계산시킨다.
  //   checkableCallback(아래 gridProps)으로 판단 → applyCheckables()가 모든 행에 적용
  useEffect(() => {
    if (checkBar && isRowCheckable) (gridRef.current?.gridView as GridView | undefined)?.applyCheckables();
  });

  // [그리드에 넣을 행] 그리드가 고쳐서 올려 보낸 배열(emitted)이 다시 내려오면 그리드 데이터를 바꾸지 않는다.
  //   realgrid-react는 rows prop이 "다른 배열"이 되면 데이터 전체를 다시 넣는데(setRows),
  //   셀 하나 고칠 때마다 그러면 입력 위치·스크롤이 초기화되기 때문.
  //   (렌더링 중 state 조정 방식은 StdPopup.tsx의 prevOpen 참고)
  const [gridRows, setGridRows] = useState(rows);
  const [prevRows, setPrevRows] = useState(rows);
  const [emitted, setEmitted] = useState<T[]>();
  if (rows !== prevRows) {
    setPrevRows(rows);
    if (rows !== emitted) setGridRows(rows);
  }

  /** 셀 값 변경을 행 배열에 반영해 부모에게 알린다 (원래 배열을 고치지 않고 새 배열을 만든다 — React 불변성) */
  const emitChange = (dataRow: number, values: Record<string, unknown>) => {
    const { rows: cur, onRowsChange: onChange } = latest.current;
    if (!onChange || !cur[dataRow]) return;
    const next = cur.map((r, i) => (i === dataRow ? { ...r, ...values } : r));
    // 다음 렌더링 전에 또 바뀌거나 commit()이 결과를 돌려줄 수 있도록 ref도 바로 갱신
    latest.current.rows = next;
    setEmitted(next);
    onChange(next);
  };

  /** RealGrid가 준 입력값 정리: 숫자 열을 비우면 undefined/NaN이 오므로 null로 통일 */
  const normalize = (name: string, value: unknown) => {
    const col = latest.current.columns.find((c) => c.name === name);
    if (col?.type === 'number') return typeof value === 'number' && !Number.isNaN(value) ? value : null;
    return value ?? '';
  };

  // [useImperativeHandle] 부모가 ref로 호출할 수 있는 함수를 정한다 (그리드 객체 전체 대신 필요한 기능만 공개)
  useImperativeHandle(ref, () => ({
    getCheckedRows: () => {
      const view = gridRef.current?.gridView as GridView | undefined;
      // getCheckedRows(): 체크된 행의 dataRow 번호 배열 → 실제 행 데이터로 바꾼다
      // 체크할 수 없는 행은 혹시 체크되어 있어도 빼고 돌려준다
      return (view?.getCheckedRows() ?? []).map((i) => latest.current.rows[i]).filter(canCheck);
    },
    commit: () => {
      // commit(true): 입력 중인 편집기 값을 확정 → onEditRowChanged → emitChange가 바로(동기) 실행된다
      gridRef.current?.gridView?.commit(true);
      return latest.current.rows;
    },
    focusCell: (rowIndex, column) => {
      const view = gridRef.current?.gridView as GridView | undefined;
      view?.setCurrent({ dataRow: rowIndex, column });
      view?.setFocus();
    },
    exportExcel: async (fileName) => {
      const view = gridRef.current?.gridView as GridView | undefined;
      if (!view || view.getItemCount() === 0) return false;
      view.commit(true); // 입력 중인 셀 값도 포함되도록 먼저 확정
      // [동적 import] import('jszip')는 이 코드가 처음 실행될 때 jszip을 따로 내려받는다
      //   → 엑셀다운로드를 누르기 전에는 앱 첫 로딩 크기에 포함되지 않는다
      const { default: JSZip } = await import('jszip');
      // exportGrid는 콜백(done)으로 끝을 알리므로 Promise로 감싸 await할 수 있게 한다
      return new Promise<boolean>((resolve) => {
        view.exportGrid({
          type: 'excel',
          target: 'local', // 서버를 거치지 않고 브라우저에서 바로 파일 저장
          fileName,
          zip: JSZip, // RealGrid는 xlsx(zip 형식)를 만들 때 JSZip이 필요하다 (번들 환경에서는 모듈을 직접 넘김)
          // [보이는 그대로] 아래는 RealGrid 기본값과 같지만 의도를 드러내기 위해 적어 둔다
          //   allColumns: false → 사용자가 숨긴 열은 제외, linear: false → 그룹 헤더(여러 줄) 유지
          //   열 순서·너비는 지금 그리드 배치(개인화 포함), 숫자는 #,##0 서식으로 나간다
          allColumns: false,
          linear: false,
          // 콤보 열(codeGroup·options)은 코드값이 아니라 화면에 보이는 이름(label)으로 내보낸다
          // (RealGrid 기본값은 false = 'RECEIVED' 같은 코드값이 그대로 나감)
          lookupDisplay: true,
          // 정렬·링크 색·입력 가능 셀 배경 등 grid.css의 모양을 화면에서 계산된 스타일 그대로 엑셀에 반영
          // (grid.css가 '.std-grid .rg-align-left'처럼 하위 선택자라, 이 옵션 없이는 정렬이 빠진다)
          useComputedStyle: true,
          showProgress: true,
          progressMessage: '엑셀 파일을 만드는 중입니다.',
          done: () => resolve(true),
        });
      });
    },
  }));

  const anyEditable = columns.some((c) => c.editable);

  // 콤보박스 열에 필요한 코드그룹을 모아 한 번에 조회 → { PR_STATUS: [...], ITEM_TYPE: [...] }
  // new Set(...)으로 중복 제거. Hook이므로 아래 if (!LICENSE_KEY) return 보다 위에서 호출해야 한다
  // (조건에 따라 Hook 호출 여부가 달라지면 안 됨 — Hook 규칙은 LoginPage.tsx 상단 참고).
  const { codeMap, isPending: codesPending } = useCodeGroups([
    ...new Set(columns.flatMap((c) => (c.codeGroup ? [c.codeGroup] : []))),
  ]);

  // 사용자별 열 설정(너비·숨김·순서) 조회·적용·저장. ready = 공통코드와 개인화 설정을 모두 받음
  const { ready, initialLayout, gridEvents } = useGridPersonalization({ gridId, columns, layout, codesPending });

  // MDI 탭이 숨겨졌다 다시 보이면(또는 팝업 크기를 바꾸면) 그리드 영역 크기가 바뀐다.
  // ResizeObserver로 크기 변화를 감지해 그리드를 다시 그리게 한다.
  // useEffect가 반환하는 함수(cleanup)는 컴포넌트가 사라질 때 실행된다 → 감시 해제.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => gridRef.current?.gridView?.resetSize());
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (!LICENSE_KEY) {
    return (
      <div className="std-grid-placeholder" style={{ height }}>
        <Alert
          type="warning"
          showIcon
          title="RealGrid 라이선스 키가 설정되지 않았습니다."
          description=".env.local 파일에 VITE_REALGRID_LICENSE=발급받은키 를 추가한 뒤 개발 서버를 다시 시작하세요."
        />
      </div>
    );
  }

  return (
    <div ref={containerRef} className="std-grid" style={{ height }}>
      {/* 코드 목록이 오기 전에 그리드를 만들면, 나중에 받은 코드명이 열에 반영되지 않는다(realgrid-react 0.9 동작).
          그래서 코드·개인화 설정 조회가 끝난 뒤에 그리드를 만든다. 둘 다 캐시되므로 두 번째부터는 바로 표시된다. */}
      {!ready ? (
        <Spin className="std-grid-loading" />
      ) : (
        <RealGridReact
          ref={gridRef}
          autoGenerateField // 열 정의로 데이터 필드도 자동 생성
          rows={gridRows as unknown as DataValues[]} // 타입 단언: 행 객체를 RealGrid가 기대하는 타입으로 맞춤
          // 열 배치(그룹 헤더 + 사용자 설정). 그리드가 만들어질 때 realgrid-react가 setColumnLayout 한다.
          // initialLayout은 처음 한 번만 계산된 값이라, 조회로 rows가 바뀌어도 다시 적용되지 않는다
          // → 사용자가 바꾼 너비·순서·숨김이 유지된다 (useGridPersonalization.ts 참고)
          layout={initialLayout}
          // [객체 펼치기] {...gridEvents}: 개인화용 이벤트(onLayoutPropertyChanged, onContextMenuPopup 등)를 props로 전달
          {...gridEvents}
          gridProps={{
            fixed: { colCount: fixedColCount },
            display: { rowHeight: 26 },
            // 편집 가능한 열이 있을 때만 편집 허용. 행 추가·삭제는 키보드가 아니라 화면의 버튼으로만 한다
            edit: { editable: anyEditable, insertable: false, appendable: false, deletable: false },
            stateBar: { visible: false },
            // checkableCallback: false를 돌려준 행은 체크박스가 비활성. item.dataRow = rows 배열의 순번
            // checkableOnly: 헤더의 전체 선택도 체크 가능한 행만 체크
            checkBar: isRowCheckable
              ? {
                  visible: checkBar,
                  checkableOnly: true,
                  checkableCallback: (_ds, item) => canCheck(latest.current.rows[item?.dataRow ?? -1]),
                }
              : { visible: checkBar },
            footer: { visible: false },
          }}
          onCurrentRowChanged={(grid) => {
            // dataRow: 원본 데이터에서의 행 번호 (정렬해도 바뀌지 않음). 선택된 행이 없으면 -1 또는 undefined
            const dataRow = grid.getCurrent().dataRow ?? -1;
            latest.current.onCurrentRowChange?.(dataRow >= 0 ? latest.current.rows[dataRow] : undefined);
          }}
          // 셀 하나를 입력하고 확정하면 호출된다. field(필드 번호) → 필드 이름으로 바꿔 행 배열에 반영
          onEditRowChanged={(grid, _itemIndex, dataRow, field, _oldValue, newValue) => {
            const name = grid.getDataSource().getOrgFieldName(field);
            emitChange(dataRow, { [name]: normalize(name, newValue) });
          }}
          // 엑셀 등에서 여러 셀을 한 번에 붙여 넣은 경우
          onEditRowPasted={(grid, _itemIndex, dataRow, fields, _oldValues, newValues) => {
            const ds = grid.getDataSource();
            const values = Object.fromEntries(
              fields.map((f, i) => {
                const name = ds.getOrgFieldName(f);
                return [name, normalize(name, newValues[i])];
              }),
            );
            emitChange(dataRow, values);
          }}
          onCellClicked={(_grid, click) => {
            // clickData: 클릭한 곳의 정보. cellType 'data'(데이터 셀)만 처리하고 헤더·빈 영역 클릭은 무시
            const { cellType, column, dataRow = -1 } = click;
            const { rows: curRows, columns: curCols, onLinkClick: onLink } = latest.current;
            const col = curCols.find((c) => c.name === column);
            if (cellType === 'data' && col?.link && dataRow >= 0 && curRows[dataRow]) {
              onLink?.(curRows[dataRow], col.name);
            }
          }}
        >
          {columns.map((col) => {
            // 콤보 열의 목록: 공통코드(codeGroup) 또는 고정 목록(options)
            //   표시(lookup)는 전체 코드로 하고(사용 중지된 코드도 이름이 보이게), 고르는 목록은 사용 중(Y)인 코드만
            const codes = col.codeGroup ? codeMap[col.codeGroup] : undefined;
            const lookup = codes ? codes.map((c) => ({ value: c.code, label: c.name })) : col.options;
            const pickable = codes
              ? codes.filter((c) => c.useYn === 'Y').map((c) => ({ value: c.code, label: c.name }))
              : col.options;
            const perRow = typeof col.editable === 'function';
            return (
              // 목록을 렌더링할 때는 각 항목에 고유한 key를 줘야 React가 변경된 항목만 효율적으로 갱신한다.
              <RGDataColumn
                key={col.name}
                name={col.name}
                fieldName={col.name}
                field={{ fieldName: col.name, dataType: col.type === 'number' ? ValueType.NUMBER : ValueType.TEXT }}
                // 필수 열: HTML 템플릿으로 헤더 앞에 빨간 * 를 붙인다 (${headerText} 자리에 values 값이 들어감)
                header={
                  col.required
                    ? {
                        text: col.header,
                        template: '<span class="rg-header-required">*</span>${headerText}',
                        values: { headerText: col.header },
                      }
                    : { text: col.header }
                }
                width={col.width ?? DEFAULT_COLUMN_WIDTH}
                // 행마다 다른 열(perRow)은 노란 배경을 셀 단위로 cellStyleCallback이 붙인다
                styleName={columnStyleName(col, !perRow && !!col.editable)}
                // 열 단위 입력 허용 (그리드 전체 editable이 true여도 이 값이 false인 열은 입력 불가)
                // 행마다 다른 열은 열 단위로는 허용해 두고, 셀마다 styleCallback이 막는다
                editable={!!col.editable}
                styleCallback={perRow ? cellStyleCallback : undefined}
                // 숫자 열 입력기는 숫자만 받는다
                editor={col.editable && col.type === 'number' ? { type: 'number' } : undefined}
                // 숫자 열은 천 단위 구분기호, 소수점 없이 표시 (지정하지 않으면 17.0 처럼 보임)
                numberFormat={col.type === 'number' ? '#,##0' : undefined}
                // [객체 펼치기] 콤보 열일 때만 콤보박스 속성을 추가한다. (lookup && {...})가 undefined면 아무것도 안 들어감
                // RealGrid 룩업: values(실제 값)와 labels(표시 이름)를 같은 순서로 주고 lookupDisplay로 이름을 표시.
                // editor dropdown = 콤보박스 편집기 (domainOnly: 목록 외 값 입력 금지, textReadOnly: 글자 입력 없이 고르기만)
                //   편집기의 values/labels는 고를 수 있는 목록. editable이 아닌 콤보 열은 표시만 한다
                {...(lookup && {
                  lookupDisplay: true,
                  values: lookup.map((o) => o.value),
                  labels: lookup.map((o) => o.label),
                  editor: {
                    type: 'dropdown',
                    domainOnly: true,
                    textReadOnly: true,
                    values: pickable?.map((o) => o.value),
                    labels: pickable?.map((o) => o.label),
                  },
                  editable: !!col.editable,
                })}
              />
            );
          })}
        </RealGridReact>
      )}
    </div>
  );
}
