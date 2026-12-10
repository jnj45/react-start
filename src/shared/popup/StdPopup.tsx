/**
 * 표준 팝업 (모달 레이어) — 모든 업무 팝업은 이 컴포넌트로 만든다.
 *
 * 공통사항 (ref/업무화면레이아웃.pptx 마지막 슬라이드)
 *   - 새 브라우저 창이 아니라 화면 위에 뜨는 모달 레이어 (AntD Modal 사용)
 *   - 타이틀바: 왼쪽 제목, 오른쪽 버튼묶음 = [닫기] + 화면별 업무버튼([저장],[수정] 등)
 *   - 타이틀바를 마우스로 끌어 이동, 가장자리·모서리를 끌어 크기 조절
 *   - 기본 크기는 브라우저 창의 80%, 최소 1000 x 800px
 *     (브라우저 창이 그보다 작으면 창 크기까지만 — 팝업이 화면 밖으로 잘리지 않도록)
 *   - 작은 공통 팝업(품목검색 등)은 width/height로 크기를 정한다. 그 값이 기본 크기이자 최소 크기가 된다.
 *
 * 사용 예)
 *   const [prNo, setPrNo] = useState<string>();
 *   <StdPopup open={!!prNo} title="구매요청조회" onClose={() => setPrNo(undefined)}
 *             actions={<Button>저장</Button>}>
 *     ...팝업 내용...
 *   </StdPopup>
 *
 * [StdPopupActions] 업무버튼을 팝업 "안쪽" 컴포넌트에서 정해야 할 때 사용한다.
 *   예) 상세 데이터를 받은 뒤에야 [저장] 버튼을 보여 줄지 알 수 있는 경우.
 *   <StdPopup open title="구매요청조회" onClose={...}>
 *     <StdPopupActions><Button>저장</Button></StdPopupActions>   ← 타이틀바 [닫기] 오른쪽에 표시됨
 *     ...내용...
 *   </StdPopup>
 *   팝업 틀은 그대로 두고 버튼만 붙이므로, 내용이 바뀌어도 팝업이 다시 열리며 깜빡이지 않는다.
 *
 * [구현 방식] AntD Modal이 제공하는 것(배경 막, ESC 닫기, 포커스 가두기, 겹침 순서)은 그대로 쓰고,
 *   이동·크기 조절만 직접 구현한다. Modal은 화면 가운데에 놓이므로
 *   위치는 "가운데에서 얼마나 벗어났는가(offset)"로 저장하고 transform: translate로 옮긴다.
 */
import {
  createContext,
  useContext,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Button, Modal } from 'antd';
import './popup.css';

const MIN_WIDTH = 1000;
const MIN_HEIGHT = 800;
const DEFAULT_RATIO = 0.8;
/** 타이틀바가 화면 밖으로 완전히 나가지 않도록 남겨 둘 최소 픽셀 */
const KEEP_VISIBLE = 80;

type Size = { width: number; height: number };
type Offset = { x: number; y: number };
/** 크기 조절 손잡이 방향: n(위) s(아래) e(오른쪽) w(왼쪽)와 그 조합(모서리) */
type Edge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
const EDGES: Edge[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

type StdPopupProps = {
  open: boolean;
  title: ReactNode;
  onClose: () => void;
  /** 타이틀바 [닫기] 오른쪽에 붙는 업무버튼 */
  actions?: ReactNode;
  /** 고정 크기(px). 지정하면 창의 80% 대신 이 크기로 열리고, 이보다 작게 줄일 수 없다 */
  width?: number;
  height?: number;
  children: ReactNode;
};

/**
 * 타이틀바 버튼 자리(DOM 요소)를 안쪽 컴포넌트에 전달하는 Context.
 * [Context] props로 여러 단계를 거치지 않고 하위 컴포넌트 어디서든 값을 꺼내 쓸 수 있다 (AppProviders.tsx 참고).
 */
const ActionsSlotContext = createContext<HTMLElement | null>(null);

/**
 * 팝업 안쪽에서 타이틀바에 업무버튼을 붙인다 (위 [StdPopupActions] 설명 참고).
 * [createPortal(내용, DOM요소)] 컴포넌트 위치와 상관없이 지정한 DOM 요소 안에 그린다.
 *   이벤트·state·Context는 원래 컴포넌트 위치 기준으로 동작한다.
 */
export function StdPopupActions({ children }: { children: ReactNode }) {
  const slot = useContext(ActionsSlotContext);
  return slot ? createPortal(children, slot) : null;
}

/** 팝업별 지정 크기 (없으면 표준 규칙: 창의 80%, 최소 1000x800) */
type FixedSize = { width?: number; height?: number };

/** 최소/최대 크기: 최소는 지정 크기 또는 1000x800, 단 브라우저 창보다 클 수는 없다 */
function sizeLimits(fixed: FixedSize = {}) {
  const maxW = window.innerWidth;
  const maxH = window.innerHeight;
  return {
    minW: Math.min(fixed.width ?? MIN_WIDTH, maxW),
    minH: Math.min(fixed.height ?? MIN_HEIGHT, maxH),
    maxW,
    maxH,
  };
}

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

function defaultSize(fixed: FixedSize = {}): Size {
  const { minW, minH, maxW, maxH } = sizeLimits(fixed);
  return {
    // 지정 크기가 있으면 그 크기(=최소 크기), 없으면 창의 80%
    width: fixed.width ? minW : clamp(Math.round(maxW * DEFAULT_RATIO), minW, maxW),
    height: fixed.height ? minH : clamp(Math.round(maxH * DEFAULT_RATIO), minH, maxH),
  };
}

/** 팝업이 화면 밖으로 사라지지 않도록 위치를 제한 (가운데 기준 offset) */
function clampOffset(o: Offset, s: Size): Offset {
  const halfFreeX = (window.innerWidth - s.width) / 2; // 가운데 정렬 시 좌우 여백
  const halfFreeY = (window.innerHeight - s.height) / 2;
  return {
    // 왼쪽 끝 = halfFreeX + x. 왼쪽/오른쪽으로 KEEP_VISIBLE 만큼은 보이게
    x: clamp(o.x, -(halfFreeX + s.width - KEEP_VISIBLE), window.innerWidth - KEEP_VISIBLE - halfFreeX),
    // 위쪽 끝 = halfFreeY + y. 타이틀바가 화면 위로 넘어가지 않게(위쪽 >= 0)
    y: clamp(o.y, -halfFreeY, window.innerHeight - KEEP_VISIBLE - halfFreeY),
  };
}

/**
 * 마우스 끌기 공통 처리: pointerdown 시점의 좌표를 기억하고,
 * 움직일 때마다 이동량(dx, dy)을 onMove에 전달한다. 손을 떼면 감시를 해제.
 */
function startDrag(e: ReactPointerEvent, onMove: (dx: number, dy: number) => void) {
  if (e.button !== 0) return; // 왼쪽 버튼만
  e.preventDefault(); // 끄는 동안 글자가 선택되지 않도록
  const startX = e.clientX;
  const startY = e.clientY;
  const move = (ev: PointerEvent) => onMove(ev.clientX - startX, ev.clientY - startY);
  const up = () => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    document.body.classList.remove('std-popup-dragging');
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  document.body.classList.add('std-popup-dragging');
}

export function StdPopup({ open, title, onClose, actions, width, height, children }: StdPopupProps) {
  const fixed = { width, height };
  // [useState 초기값 함수] useState(() => ...)처럼 함수를 넘기면 처음 한 번만 실행된다.
  const [size, setSize] = useState<Size>(() => defaultSize(fixed));
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 });

  // [렌더링 중 state 조정] 팝업이 새로 열릴 때마다 기본 크기·가운데 위치로 되돌린다.
  // 이전 open 값을 state로 기억해 두고 "닫힘 → 열림"으로 바뀐 렌더링에서만 초기화한다.
  // (useEffect로 하면 이전 크기로 한 번 그려진 뒤 다시 그려지므로 이 방식이 React 권장 방식)
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setSize(defaultSize(fixed));
      setOffset({ x: 0, y: 0 });
    }
  }

  // StdPopupActions가 버튼을 그려 넣을 자리. [ref 콜백] ref={setSlot}처럼 함수를 주면
  // 요소가 화면에 붙을 때 그 요소를 인자로 호출한다 → state에 넣어 Context로 전달
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  // 끌기 시작 시점의 크기·위치 (이동량을 더할 기준값). 화면 표시와 무관하므로 state가 아닌 ref
  const origin = useRef({ size, offset });

  const onTitleDown = (e: ReactPointerEvent) => {
    // 타이틀바 안의 버튼을 누른 경우는 이동하지 않음
    if ((e.target as HTMLElement).closest('button')) return;
    origin.current = { size, offset };
    startDrag(e, (dx, dy) => {
      const o = origin.current;
      setOffset(clampOffset({ x: o.offset.x + dx, y: o.offset.y + dy }, o.size));
    });
  };

  const onResizeDown = (edge: Edge) => (e: ReactPointerEvent) => {
    origin.current = { size, offset };
    startDrag(e, (dx, dy) => {
      const o = origin.current;
      const { minW, minH } = sizeLimits(fixed);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      // 계산하기 쉽도록 "가운데 기준 offset"을 화면 좌표(왼쪽·위·오른쪽·아래)로 바꾼다.
      let left = (vw - o.size.width) / 2 + o.offset.x;
      let top = (vh - o.size.height) / 2 + o.offset.y;
      let right = left + o.size.width;
      let bottom = top + o.size.height;
      // 끄는 쪽 변만 움직인다. 최소 크기보다 작아지거나 브라우저 창 밖으로 나가지 않게 제한
      // (Math.max/min: 이미 창 밖에 걸쳐 있던 팝업이라도 그 위치에서 더 나가지는 않게)
      if (edge.includes('e')) right = clamp(right + dx, left + minW, Math.max(vw, right));
      if (edge.includes('w')) left = clamp(left + dx, Math.min(0, left), right - minW);
      if (edge.includes('s')) bottom = clamp(bottom + dy, top + minH, Math.max(vh, bottom));
      if (edge.includes('n')) top = clamp(top + dy, Math.min(0, top), bottom - minH);
      const width = right - left;
      const height = bottom - top;
      // 다시 "가운데 기준 offset"으로 되돌린다 (Modal은 가운데 정렬이므로)
      setSize({ width, height });
      setOffset({ x: left - (vw - width) / 2, y: top - (vh - height) / 2 });
    });
  };

  return (
    <Modal
      open={open}
      onCancel={onClose} // ESC 키로 닫을 때 호출
      centered
      width={size.width}
      style={{ maxWidth: 'none' }} // AntD 기본 최대폭(창 너비-16px) 해제 → 크기는 위에서 직접 제한
      title={null}
      footer={null}
      closable={false} // AntD 기본 X 버튼 대신 타이틀바의 [닫기] 사용
      mask={{ closable: false }} // 배경을 클릭해도 닫히지 않음 (입력 중 실수로 닫히는 것 방지)
      destroyOnHidden // 닫으면 내용을 제거 → 다음에 열 때 새로 조회·초기화
      className="std-popup"
      styles={{ container: { padding: 0, height: size.height }, body: { height: '100%' } }}
      // modalRender: Modal 상자를 감싸는 요소를 바꿀 수 있다. 여기서 위치 이동과 크기 조절 손잡이를 붙인다.
      modalRender={(node) => (
        <div className="std-popup-frame" style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}>
          {node}
          {EDGES.map((edge) => (
            <div
              key={edge}
              className={`std-popup-resize std-popup-resize-${edge}`}
              onPointerDown={onResizeDown(edge)}
            />
          ))}
        </div>
      )}
    >
      <div className="std-popup-layout">
        <div className="std-popup-titlebar" onPointerDown={onTitleDown}>
          <h2 className="std-popup-title">{title}</h2>
          <div className="std-popup-actions">
            <Button onClick={onClose}>닫기</Button>
            {actions}
            {/* display: contents → 감싸는 span 없이 버튼이 바로 나란히 놓인 것처럼 배치된다 */}
            <span ref={setSlot} className="std-popup-actions-slot" />
          </div>
        </div>
        <div className="std-popup-body">
          <ActionsSlotContext.Provider value={slot}>{children}</ActionsSlotContext.Provider>
        </div>
      </div>
    </Modal>
  );
}
