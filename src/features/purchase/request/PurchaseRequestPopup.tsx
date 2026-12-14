/**
 * 구매요청 팝업 — 상세조회·수정·등록을 같은 소스·같은 레이아웃으로 처리한다.
 *   - 상세조회: 목록에서 구매요청번호 클릭 → target = { mode: 'detail', prNo }
 *       · 작성중(DRAFT) + 본인이 작성한 건 → 수정 가능. 타이틀바 [저장] / [구매요청]
 *       · 그 외(구매요청 이후 상태, 다른 사람의 작성중 건) → 모든 항목 수정 불가 (조회만)
 *   - 등록:     목록의 [신규등록]           → target = { mode: 'new', company }. 타이틀바 [임시저장] / [구매요청]
 *
 * 구조: StdPopup(공통 팝업 틀) 안에 기본정보 / 구매진행정보 / 구매요청품목 / 첨부파일 (RequestBody)
 *   - 모든 모드가 기본정보를 RHF 폼으로 그린다. 조회는 readOnly로 값만 보여 주고,
 *     등록·수정은 같은 입력칸에 값을 입력한다 → 화면 배치가 항상 같다.
 *   - 입력이 가능한 경우(등록·수정)는 RequestEditor 하나가 처리한다. 등록은 구매진행정보를 숨긴다.
 *   - 첨부파일은 공통 AttachFiles(shared/file)가 처리한다. 조회는 내려받기만, 등록·수정은 추가·삭제도 가능
 *   - 결재문서 보기는 아직 구현하지 않았다.
 *
 * [저장 처리 순서] [임시저장]·[저장]·[구매요청] 공통
 *   1) 그리드에서 입력 중인 셀 확정 (StdGridHandle.commit)
 *   2) 수정 팝업의 [저장]이면 바뀐 내용(기본정보·품목·첨부파일)이 있는지 확인 → 없으면 '변경사항이 없습니다.'
 *   3) 기본정보 Zod 검증 (handleSubmit) → 실패하면 입력칸 아래 오류 + 첫 오류 알림
 *   4) 품목 1건 이상, 행마다 PurchaseRequestItemSchema 검증 → 실패하면 그 셀로 이동
 *   5) 확인창('저장하시겠습니까?' / '구매요청하시겠습니까?') → [확인]이면
 *   6) 첨부파일 반영 + 저장: AttachFilesHandle.commit이 추가한 파일 업로드(진행바) → 등록 POST / 수정 PUT(첨부파일 ID 포함)
 *      → 삭제한 파일 삭제 순으로 처리 → 성공 알림, 팝업 닫기, 목록 자동 재조회(api.ts)
 *      / 실패 시 'OO이 실패하였습니다.' (파일 용량 초과 등 서버 사유를 함께 표시)
 *
 * [팝업 틀과 버튼] StdPopup은 바깥(PurchaseRequestPopup 아래)에서 한 번만 그리고,
 *   업무버튼은 내용 컴포넌트가 StdPopupActions로 타이틀바에 붙인다 (StdPopup.tsx 참고).
 *   → 상세 데이터를 받은 뒤 수정 가능 여부를 판단해도 팝업이 다시 열리며 깜빡이지 않는다.
 *   팝업을 열 때마다 내용 컴포넌트가 새로 만들어지므로 입력값은 항상 처음 값에서 시작한다.
 *
 * [props drilling 줄이기] 여러 단계 아래 컴포넌트가 쓰는 값은 props로 넘기지 않고 직접 꺼낸다
 *   - 팝업 대상·닫기: 모듈 store (store.ts) → usePurchaseRequestStore((s) => s.popup / s.closePopup)
 *   - 폼(control·setValue): RHF <FormProvider> → 하위에서 useFormContext()
 *   - 서버 데이터(구매요청번호·진행상태·첨부 등): usePopupHeader()가 상세조회 Hook을 다시 호출
 *     (같은 queryKey라 서버에 다시 요청하지 않고 캐시를 읽는다)
 */
import { useId, useRef, useState, type ReactNode, type Ref } from 'react';
import { Alert, App, Button, Result, Tooltip } from 'antd';
import { DeleteOutlined, FileSearchOutlined, PlusOutlined, SaveOutlined, SendOutlined } from '@ant-design/icons';
import { FormProvider, useForm, useFormContext, useWatch, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { StdPopup, StdPopupActions } from '../../../shared/popup/StdPopup';
import { DetailField, DetailTable } from '../../../shared/page/DetailTable';
import { PageLoading } from '../../../shared/page/PageLoading';
import { SectionHeader } from '../../../shared/page/SectionHeader';
import { AttachFiles, type AttachFilesHandle } from '../../../shared/file/AttachFiles';
import { StdGrid, type StdGridHandle } from '../../../shared/grid/StdGrid';
import { FormCodeRadio } from '../../../shared/form/FormCodeRadio';
import { FormCodeSelect } from '../../../shared/form/FormCodeSelect';
import { FormDate } from '../../../shared/form/FormDate';
import { FormInput } from '../../../shared/form/FormInput';
import { FormNumber } from '../../../shared/form/FormNumber';
import { FormTextArea } from '../../../shared/form/FormTextArea';
import { useCodeName } from '../../../shared/api/codes';
import { getErrorMessage } from '../../../shared/api/client';
import { useAuthStore } from '../../auth/authStore';
import { ItemSearchPopup } from '../../master/item/ItemSearchPopup';
import {
  usePurchaseRequestDetail,
  usePurchaseRequestItems,
  useSavePurchaseRequest,
  useUpdatePurchaseRequest,
} from './api';
import { detailItemColumns, POPUP_ITEM_FIXED_COLS, registerItemColumns } from './columns';
import {
  defaultRequestForm,
  PurchaseRequestFormSchema,
  PurchaseRequestItemSchema,
  REMARK_MAX_BYTES,
  today,
  UNIT_PRICE_CONTRACT,
  type PurchaseRequestForm,
} from './schema';
import { usePurchaseRequestStore } from './store';
import type {
  Item,
  PurchaseRequestDetailResponse,
  PurchaseRequestItem,
  PurchaseRequestSaveRequest,
  PurchaseRequestSaveRequestAction,
  SaveItem,
} from '../../../shared/api/generated/model';
import type { PurchaseRequestItemRow } from './types';

/** 모듈 store의 popup 값이 있으면 열린다 (props 없음). 열기는 목록 화면이 store의 openNew/openDetail로 한다 */
export function PurchaseRequestPopup() {
  const target = usePurchaseRequestStore((s) => s.popup);
  if (!target) return null;
  // target.mode로 좁힌 뒤에는 TypeScript가 target.prNo / target.company 중 있는 쪽만 허용한다
  // (구별된 유니온 — types.ts의 PurchaseRequestPopupTarget)
  return target.mode === 'new' ? <RegisterContent company={target.company} /> : <DetailContent prNo={target.prNo} />;
}

/** 지금 팝업의 구매요청번호. 신규등록이면 undefined */
function usePopupPrNo() {
  return usePurchaseRequestStore((s) => (s.popup?.mode === 'detail' ? s.popup.prNo : undefined));
}

/* ───────────────────────── 상세조회 (+ 작성중 건 수정) ───────────────────────── */

/** 작성중 상태만 수정할 수 있다. 구매요청 이후 상태는 모두 조회 전용 */
const EDITABLE_STATUS = 'DRAFT';

function DetailContent({ prNo }: { prNo: string }) {
  const closePopup = usePurchaseRequestStore((s) => s.closePopup);
  const detailQuery = usePurchaseRequestDetail(prNo);
  // 수정 화면은 품목을 처음 값으로 받아 시작하므로 품목 조회도 끝난 뒤에 그린다
  const itemsQuery = usePurchaseRequestItems(prNo);
  const user = useAuthStore((s) => s.user);

  let body: ReactNode;
  if (detailQuery.isPending || itemsQuery.isPending) {
    body = <PageLoading />;
  } else if (detailQuery.isError || itemsQuery.isError) {
    body = <Result status="warning" title={getErrorMessage(detailQuery.error ?? itemsQuery.error)} />;
  } else {
    const d = detailQuery.data;
    const isDraft = d.prStatus === EDITABLE_STATUS;
    const isMine = !!user && d.requesterId === user.userId;
    body =
      isDraft && isMine ? (
        <RequestEditor
          // 구매요청일자는 수정할 때도 오늘로 고정 (저장하면 오늘 날짜로 바뀐다)
          initialForm={{ ...toForm(d), reqDate: today() }}
          initialItems={itemsQuery.data}
        />
      ) : (
        <RequestReadOnly
          initialForm={toForm(d)}
          items={itemsQuery.data}
          notice={isDraft ? '본인이 작성한 구매요청만 수정할 수 있습니다.' : undefined}
        />
      );
  }

  return (
    <StdPopup open title="구매요청조회" onClose={closePopup}>
      {body}
    </StdPopup>
  );
}

type ReadOnlyProps = { initialForm: PurchaseRequestForm; items: PurchaseRequestItem[]; notice?: string };

/** 조회 전용: 같은 입력 컴포넌트를 readOnly로 그린다 (버튼 없음) */
function RequestReadOnly({ initialForm, items, notice }: ReadOnlyProps) {
  // 조회 전용이지만 등록·수정과 같은 입력 컴포넌트를 쓰기 위해 폼에 값을 넣어 둔다 (검증은 하지 않음)
  const methods = useForm<PurchaseRequestForm>({ defaultValues: initialForm });

  return (
    // [FormProvider] 폼 기능 전체(methods)를 하위 컴포넌트에 공유 → BasicInfo가 useFormContext()로 꺼낸다
    <FormProvider {...methods}>
      {notice && <Alert style={{ marginBottom: 10 }} type="info" showIcon title={notice} />}
      <RequestBody
        readOnly
        itemCount={items.length}
        itemGrid={
          <StdGrid
            gridId="purchase.request.register.detail-popup.items"
            columns={detailItemColumns}
            rows={items}
            fixedColCount={POPUP_ITEM_FIXED_COLS}
            height={200}
            checkBar
          />
        }
      />
    </FormProvider>
  );
}

/** 상세 응답 → 폼 값 (폼에 있는 필드만 골라 담는다) */
function toForm(d: PurchaseRequestDetailResponse): PurchaseRequestForm {
  return {
    company: d.company,
    prName: d.prName,
    itemType: d.itemType,
    contractType: d.contractType,
    reqType: d.reqType,
    inOut: d.inOut,
    currency: d.currency,
    budget: d.budget,
    dueDate: d.dueDate,
    contractStart: d.contractStart,
    contractEnd: d.contractEnd,
    reqDate: d.reqDate,
    remark: d.remark,
  };
}

/* ───────────────────────── 신규등록 ───────────────────────── */

function RegisterContent({ company }: { company: string }) {
  const closePopup = usePurchaseRequestStore((s) => s.closePopup);
  return (
    <StdPopup open title="구매요청등록" onClose={closePopup}>
      <RequestEditor initialForm={defaultRequestForm(company)} initialItems={[]} />
    </StdPopup>
  );
}

/* ───────────────────────── 입력 화면 (등록·수정 공통) ───────────────────────── */

/** 그리드 행 → 저장 요청의 품목 (화면용 순번 seq와 구매진행상태는 서버가 정하므로 보내지 않음) */
function toSaveItem(r: PurchaseRequestItemRow): SaveItem {
  return {
    itemCode: r.itemCode,
    itemName: r.itemName,
    spec: r.spec,
    reqUnit: r.reqUnit,
    orderUnit: r.orderUnit,
    minOrderQty: r.minOrderQty,
    orderConvQty: r.orderConvQty,
    qty: r.qty ?? 0, // 검증을 통과했으므로 숫자다. ?? 0은 타입(number)을 맞추기 위한 것
    deliveryPlace: r.deliveryPlace.trim(),
    model: r.model,
    remark: r.remark,
  };
}

/** 품목 목록이 처음과 달라졌는지 (추가·삭제·입력값 변경). 저장할 값만 비교한다 */
const itemsChanged = (rows: PurchaseRequestItemRow[], initial: PurchaseRequestItemRow[]) =>
  JSON.stringify(rows.map(toSaveItem)) !== JSON.stringify(initial.map(toSaveItem));

type RequestEditorProps = {
  initialForm: PurchaseRequestForm;
  initialItems: PurchaseRequestItemRow[];
};

function RequestEditor({ initialForm, initialItems }: RequestEditorProps) {
  // 수정할 구매요청번호(없으면 신규등록)와 닫기 기능은 store에서 직접 꺼낸다
  const prNo = usePopupPrNo();
  const closePopup = usePurchaseRequestStore((s) => s.closePopup);
  const isNew = !prNo;
  // modal.confirm: 확인/취소 창. App.useApp()으로 꺼내야 테마가 적용된다 (CLAUDE.md 코딩 규칙)
  const { message, modal } = App.useApp();
  // [formState.isDirty] 입력값이 defaultValues와 하나라도 다르면 true (다시 원래 값으로 고치면 false)
  // formState에서 꺼내 읽어야 RHF가 이 값의 변화를 추적한다
  // methods: 폼 기능 전체. 아래 <FormProvider {...methods}>로 하위(BasicInfo)에 공유한다
  const methods = useForm<PurchaseRequestForm>({
    resolver: zodResolver(PurchaseRequestFormSchema),
    defaultValues: initialForm,
  });
  const {
    handleSubmit,
    formState: { isDirty },
  } = methods;

  // 품목 그리드 행: 저장하기 전까지 화면에서 고치는 "입력 중인" 데이터이므로 컴포넌트 state로 관리한다
  // (조회 결과를 처음 값으로만 쓰고 그 뒤로는 사용자가 고친 값 — 서버 데이터를 복사해 두는 것과 다름)
  const [items, setItems] = useState<PurchaseRequestItemRow[]>(initialItems);
  const gridRef = useRef<StdGridHandle<PurchaseRequestItemRow>>(null);
  // 첨부파일: 추가·삭제는 화면에만 두었다가 저장할 때 commit으로 서버에 반영한다 (AttachFiles.tsx 상단 참고)
  const attachRef = useRef<AttachFilesHandle>(null);
  const [itemSearchOpen, setItemSearchOpen] = useState(false);

  // Hook은 조건 없이 항상 호출해야 하므로 두 mutation을 모두 만들고, 쓸 것만 고른다 (Hook 규칙은 LoginPage.tsx 상단 참고)
  // mutateAsync: Promise를 돌려주므로 await로 결과(구매요청번호)를 받을 수 있다. isPending: 저장 중
  const create = useSavePurchaseRequest();
  const update = useUpdatePurchaseRequest(prNo ?? '');
  const saving = create.isPending || update.isPending;
  /** 어느 버튼으로 저장 중인지 (그 버튼에만 로딩 표시) */
  const [savingAction, setSavingAction] = useState<PurchaseRequestSaveRequestAction>();

  /** 버튼 이름: 작성중으로 저장하는 버튼은 등록에서 [임시저장], 수정에서 [저장] */
  const labelOf = (action: PurchaseRequestSaveRequestAction) =>
    action === 'REQUEST' ? '구매요청' : isNew ? '임시저장' : '저장';

  /** 품목검색에서 고른 품목 추가. 이미 있는 품목코드는 건너뛴다 */
  const addItems = (selected: Item[]) => {
    const current = gridRef.current?.commit() ?? items;
    const existing = new Set(current.map((r) => r.itemCode));
    const fresh = selected.filter((it) => !existing.has(it.itemCode));
    const nextSeq = current.reduce((max, r) => Math.max(max, r.seq), 0) + 1;
    const newRows: PurchaseRequestItemRow[] = fresh.map((it, i) => ({
      ...it, // 품목코드·품목명·규격·신청단위·발주단위·최소발주수량·발주환산수량
      seq: nextSeq + i, // 화면 안에서 행을 구별하는 번호 (저장 시 서버가 1부터 다시 매김)
      progressStatus: '', // 저장 전에는 구매진행상태가 없다
      qty: null,
      deliveryPlace: '',
      model: '',
      remark: '',
    }));
    // [...a, ...b]: 두 배열을 이어 붙인 새 배열 (기존 배열을 직접 바꾸지 않는다)
    setItems([...current, ...newRows]);
    const skipped = selected.length - fresh.length;
    if (skipped > 0) message.info(`이미 추가된 품목 ${skipped}건은 제외했습니다.`);
  };

  /** 체크한 품목을 그리드에서 삭제 (서버에는 저장 시점에 반영) */
  const removeItems = () => {
    const current = gridRef.current?.commit() ?? items;
    const checked = gridRef.current?.getCheckedRows() ?? [];
    if (checked.length === 0) {
      message.warning({ key: 'pr-edit', content: '삭제할 품목을 선택하세요.' });
      return;
    }
    setItems(current.filter((r) => !checked.includes(r)));
  };

  /** 기본정보 검증 실패: 첫 번째 오류를 알림으로도 보여 준다 (입력칸 아래에도 표시됨) */
  const onInvalid = (errors: FieldErrors<PurchaseRequestForm>) => {
    const first = Object.values(errors)[0]?.message;
    if (first) message.warning({ key: 'pr-edit', content: first });
  };

  /** 품목 검증. 문제가 있으면 알림 + 해당 셀로 이동하고 false */
  const validateItems = (rows: PurchaseRequestItemRow[]) => {
    if (rows.length === 0) {
      message.warning({ key: 'pr-edit', content: '구매요청품목을 1건 이상 추가하세요.' });
      return false;
    }
    // entries(): [순번, 값] 쌍으로 반복 → 몇 번째 행인지 알 수 있다
    for (const [index, row] of rows.entries()) {
      // safeParse: 오류를 던지지 않고 { success, error }로 돌려준다 (반복 중 검사에 적합)
      const result = PurchaseRequestItemSchema.safeParse(row);
      if (!result.success) {
        const issue = result.error.issues[0];
        message.warning({ key: 'pr-edit', content: `구매요청품목 ${index + 1}행: ${issue.message}` });
        gridRef.current?.focusCell(index, String(issue.path[0]));
        return false;
      }
    }
    return true;
  };

  /** 저장 성공 문구 */
  const successMessage = (action: PurchaseRequestSaveRequestAction, savedNo: string) => {
    if (isNew) return `${labelOf(action)} 되었습니다. (구매요청번호: ${savedNo})`;
    return action === 'DRAFT' ? '저장되었습니다.' : '구매요청 되었습니다.';
  };

  const onSave = (action: PurchaseRequestSaveRequestAction) => {
    // 1) 입력 중인 셀 확정. 이번 클릭 처리에서는 state(items)가 아직 갱신 전이므로 반환값을 쓴다
    const rows = gridRef.current?.commit() ?? items;

    // 2) 수정 화면의 [저장]: 바뀐 내용이 없으면 서버에 보내지 않는다
    //    ([구매요청]은 내용이 같아도 상태를 바꾸는 요청이므로 그대로 진행)
    const attachChanged = attachRef.current?.isDirty() ?? false;
    if (!isNew && action === 'DRAFT' && !isDirty && !itemsChanged(rows, initialItems) && !attachChanged) {
      message.info({ key: 'pr-edit', content: '변경사항이 없습니다.' });
      return;
    }

    // 3) handleSubmit(성공, 실패)(): 검증 함수를 만들고 바로 실행 (PurchaseRequestRegistList.tsx 참고)
    void handleSubmit(async (values) => {
      if (!validateItems(rows)) return;
      // 4) 확인창. await: 사용자가 [확인](true) 또는 [취소](false)를 누를 때까지 기다린다
      const confirmed = await modal.confirm({
        title: action === 'REQUEST' ? '구매요청하시겠습니까?' : '저장하시겠습니까?',
        okText: '확인',
        cancelText: '취소',
      });
      if (!confirmed) return;
      setSavingAction(action);
      try {
        // 저장 함수를 commit에 넘긴다 → 파일 업로드로 받은 첨부파일 ID를 저장 요청에 담아 호출해 준다
        const saveRequest = (attachId: string) => {
          const body: PurchaseRequestSaveRequest = { action, ...values, attachId, items: rows.map(toSaveItem) };
          return isNew ? create.mutateAsync(body) : update.mutateAsync(body);
        };
        const result = attachRef.current ? await attachRef.current.commit(saveRequest) : await saveRequest('');
        message.success(successMessage(action, result.prNo));
        closePopup();
      } catch (e) {
        // 서버가 이유를 보냈으면(권한 없음·상태 변경 등) 함께 보여 준다. 없으면 기본 문구만
        const reason = getErrorMessage(e, '');
        message.error(`${labelOf(action)}이 실패하였습니다.${reason ? ` (${reason})` : ''}`);
      } finally {
        setSavingAction(undefined);
      }
    }, onInvalid)();
  };

  return (
    <FormProvider {...methods}>
      {/* 타이틀바 [닫기] 오른쪽에 붙는 업무버튼 (StdPopup.tsx의 StdPopupActions 참고) */}
      <StdPopupActions>
        <Button
          icon={<SaveOutlined />}
          loading={savingAction === 'DRAFT'}
          disabled={saving}
          onClick={() => onSave('DRAFT')}
        >
          {labelOf('DRAFT')}
        </Button>
        <Button
          type="primary"
          icon={<SendOutlined />}
          loading={savingAction === 'REQUEST'}
          disabled={saving}
          onClick={() => onSave('REQUEST')}
        >
          구매요청
        </Button>
      </StdPopupActions>

      <RequestBody
        attachRef={attachRef}
        itemCount={items.length}
        itemExtra={
          // <>...</>(Fragment): 감싸는 태그 없이 여러 요소를 하나로 묶어 전달. 버튼 간격은 SectionHeader가 처리
          <>
            <Button size="small" icon={<PlusOutlined />} onClick={() => setItemSearchOpen(true)}>
              추가
            </Button>
            <Button size="small" icon={<DeleteOutlined />} onClick={removeItems}>
              삭제
            </Button>
          </>
        }
        itemGrid={
          <StdGrid
            ref={gridRef} // 체크된 행 조회·입력 확정·셀 이동에 사용 (StdGrid.tsx 상단 참고)
            gridId="purchase.request.register.regist-popup.items" // 등록·수정 공통 입력 그리드
            columns={registerItemColumns} // 입력 가능 열·필수 표시는 columns.ts에서 지정
            rows={items}
            fixedColCount={POPUP_ITEM_FIXED_COLS}
            height={200}
            checkBar
            // 셀을 고치면 바뀐 행 배열이 그대로 state에 들어간다
            onRowsChange={setItems}
          />
        }
      />
      {/* 팝업 위에 뜨는 품목검색 공통팝업 (AntD Modal이 겹침 순서를 처리) */}
      <ItemSearchPopup open={itemSearchOpen} onClose={() => setItemSearchOpen(false)} onSelect={addItems} />
    </FormProvider>
  );
}

/* ───────────────────────── 공통 레이아웃 ───────────────────────── */

/**
 * 폼에 없는 표시 전용 값(서버가 정하는 값). 상세조회면 상세 응답에서, 신규등록이면 로그인 사용자로 만든다.
 * [사용자 정의 Hook] 이름이 use로 시작하고 안에서 다른 Hook을 부르는 함수. 여러 컴포넌트가 같은 로직을 공유한다.
 *   usePurchaseRequestDetail은 DetailContent와 같은 queryKey라 서버에 다시 요청하지 않고 캐시를 읽는다.
 */
function usePopupHeader() {
  const prNo = usePopupPrNo();
  const { data: d } = usePurchaseRequestDetail(prNo); // 신규등록(prNo 없음)이면 조회하지 않는다
  // Zustand selector로 로그인 사용자만 구독 (authStore.ts 참고)
  const user = useAuthStore((s) => s.user);
  if (!d) {
    return {
      prNo: '', // 저장할 때 서버가 채번
      prStatus: '',
      requester: user?.userName ?? '',
      reqDept: user?.deptName ?? '',
      approvalNo: '',
      progress: undefined, // 신규등록은 구매진행정보 영역을 숨긴다 (저장 후 상세조회에서 표시)
      attachId: '', // 첫 파일을 올릴 때 서버가 매긴다
    };
  }
  return {
    prNo: d.prNo,
    prStatus: d.prStatus,
    requester: d.requester,
    reqDept: d.reqDept,
    approvalNo: d.approvalNo,
    progress: { buyer: d.buyer, receiptDate: d.receiptDate },
    attachId: d.attachId,
  };
}

type RequestBodyProps = {
  /** true = 상세조회 (값만 표시) */
  readOnly?: boolean;
  itemCount: number;
  /** 구매요청품목 제목 줄 오른쪽 버튼 */
  itemExtra?: ReactNode;
  /** 구매요청품목 그리드. 조회·입력에 따라 다른 그리드를 받는다 ([슬롯] JSX를 prop으로 전달) */
  itemGrid: ReactNode;
  /** 입력 화면에서 저장할 때 첨부파일을 반영하기 위한 ref (조회 전용은 없음) */
  attachRef?: Ref<AttachFilesHandle>;
};

function RequestBody({ readOnly, itemCount, itemExtra, itemGrid, attachRef }: RequestBodyProps) {
  const { progress, attachId } = usePopupHeader();
  return (
    <>
      <SectionHeader title="기본정보" />
      <BasicInfo readOnly={readOnly} />

      {/* progress가 있을 때만 그린다 (조건부 렌더링) */}
      {progress && (
        <>
          <SectionHeader title="구매진행정보" />
          <DetailTable>
            <DetailField label="구매담당자">{progress.buyer}</DetailField>
            <DetailField label="접수일자">{progress.receiptDate}</DetailField>
            <DetailField />
          </DetailTable>
        </>
      )}

      <SectionHeader title="구매요청품목" count={itemCount} extra={itemExtra} />
      {itemGrid}

      <div style={{ height: 18 }} />
      <SectionHeader title="첨부파일" />
      <DetailTable columns={1}>
        <DetailField label="첨부파일">
          <AttachFiles ref={attachRef} attachId={attachId} readOnly={readOnly} />
        </DetailField>
      </DetailTable>
    </>
  );
}

/**
 * 기본정보 표. 한 줄에 3쌍(항목명+값).
 * 회사·구매요청일자는 모든 모드에서 변경 불가. 계약기간은 단가계약일 때만 입력 가능.
 */
function BasicInfo({ readOnly }: { readOnly?: boolean }) {
  // [useFormContext] 위쪽 <FormProvider>가 공유한 폼 기능을 꺼낸다 → control을 props로 받지 않아도 된다
  const { control, setValue } = useFormContext<PurchaseRequestForm>();
  const info = usePopupHeader();
  // useId로 만든 id를 항목명(label의 htmlFor)과 입력칸에 함께 주면 둘이 연결된다 (FormInput.tsx 참고)
  const id = useId();
  const statusName = useCodeName('PR_STATUS', info.prStatus);
  // [useWatch] 폼 값 하나를 구독한다. 계약유형이 바뀌면 이 컴포넌트가 다시 그려져 계약기간 입력 가능 여부가 바뀐다
  const contractType = useWatch({ control, name: 'contractType' });
  const isUnitPrice = contractType === UNIT_PRICE_CONTRACT;
  // 오늘 이전 날짜는 달력에서 고를 수 없게 (조회 화면은 readOnly라 상관없음)
  const minDate = today();

  /** 계약유형이 단가계약이 아니게 바뀌면 계약기간을 비운다 (사용자가 라디오를 바꿨을 때만 호출됨) */
  const onContractTypeChange = (value: string) => {
    if (value === UNIT_PRICE_CONTRACT) return;
    // setValue(필드, 값, 옵션): 코드로 폼 값을 바꾼다. shouldDirty: 변경사항으로 인정, shouldValidate: 오류 표시 갱신
    const opts = { shouldDirty: true, shouldValidate: true };
    setValue('contractStart', '', opts);
    setValue('contractEnd', '', opts);
  };

  return (
    <DetailTable>
      <DetailField label="회사" required htmlFor={`${id}-company`}>
        <FormCodeSelect name="company" control={control} groupCode="COMPANY" id={`${id}-company`} disabled />
      </DetailField>
      <DetailField label="구매요청번호">{info.prNo}</DetailField>
      <DetailField label="진행상태">{statusName}</DetailField>

      <DetailField label="구매요청명" required span={3} htmlFor={`${id}-name`}>
        <FormInput name="prName" control={control} id={`${id}-name`} readOnly={readOnly} maxLength={200} />
      </DetailField>

      <DetailField label="품목구분" required htmlFor={`${id}-itemType`}>
        <FormCodeRadio
          name="itemType"
          control={control}
          groupCode="ITEM_TYPE"
          id={`${id}-itemType`}
          readOnly={readOnly}
        />
      </DetailField>
      <DetailField label="계약유형" required htmlFor={`${id}-contractType`}>
        <FormCodeRadio
          name="contractType"
          control={control}
          groupCode="CONTRACT_TYPE"
          id={`${id}-contractType`}
          readOnly={readOnly}
          onValueChange={onContractTypeChange}
        />
      </DetailField>
      <DetailField label="요청구분" required htmlFor={`${id}-reqType`}>
        <FormCodeRadio name="reqType" control={control} groupCode="REQ_TYPE" id={`${id}-reqType`} readOnly={readOnly} />
      </DetailField>

      <DetailField label="내/외자" required htmlFor={`${id}-inOut`}>
        <FormCodeRadio name="inOut" control={control} groupCode="IN_OUT" id={`${id}-inOut`} readOnly={readOnly} />
      </DetailField>
      <DetailField label="예산" htmlFor={`${id}-budget`}>
        {/* 통화 콤보는 상세조회에서 바꿀 수 없게 disabled (Select에는 readOnly가 없음) */}
        <FormCodeSelect
          name="currency"
          control={control}
          groupCode="CURRENCY"
          disabled={readOnly}
          style={{ width: 90 }}
        />
        <FormNumber name="budget" control={control} id={`${id}-budget`} readOnly={readOnly} min={0} />
      </DetailField>
      <DetailField />

      <DetailField label="납품기한" required htmlFor={`${id}-due`}>
        <FormDate name="dueDate" control={control} id={`${id}-due`} readOnly={readOnly} minDate={minDate} />
      </DetailField>
      {/* 단가계약일 때만 필수(*) 표시 + 입력 가능. 그 외에는 회색(disabled)으로 막는다 */}
      <DetailField label="계약기간" required={isUnitPrice} htmlFor={`${id}-cstart`}>
        <FormDate
          name="contractStart"
          control={control}
          id={`${id}-cstart`}
          readOnly={readOnly}
          disabled={!readOnly && !isUnitPrice}
          minDate={minDate}
          ariaLabel="계약시작일"
        />
        ~
        <FormDate
          name="contractEnd"
          control={control}
          readOnly={readOnly}
          disabled={!readOnly && !isUnitPrice}
          minDate={minDate}
          ariaLabel="계약종료일"
        />
      </DetailField>
      <DetailField />

      <DetailField label="구매요청자">
        {info.requester} / {info.reqDept}
      </DetailField>
      {/* 구매요청일자: 등록·수정 모두 오늘로 고정, 수정 불가 */}
      <DetailField label="구매요청일자" htmlFor={`${id}-reqDate`}>
        <FormDate name="reqDate" control={control} id={`${id}-reqDate`} readOnly />
      </DetailField>
      <DetailField label="결재번호">
        {info.approvalNo}
        {info.approvalNo && (
          <Tooltip title="결재문서 보기 (추후 구현)">
            <Button size="small" icon={<FileSearchOutlined />} aria-label="결재문서 보기" />
          </Tooltip>
        )}
      </DetailField>

      <DetailField label="비고" span={3} htmlFor={`${id}-remark`}>
        <FormTextArea
          name="remark"
          control={control}
          id={`${id}-remark`}
          readOnly={readOnly}
          rows={4}
          maxBytes={REMARK_MAX_BYTES}
          placeholder="1,000 Byte 입력 가능합니다.(한글 1자=3Byte, 영문/숫자 1자=1Byte)"
        />
      </DetailField>
    </DetailTable>
  );
}
