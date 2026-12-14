/**
 * 구매요청등록 화면 (메뉴: 구매요청 > 구매요청 > 구매요청등록)
 *
 * 화면 구성 (업무 화면 표준 구조 — 새 화면을 만들 때 이 파일을 참고)
 *   1. PageHeader     제목·즐겨찾기·위치 경로 + 실행 버튼
 *   2. SearchPanel    검색조건 (4열 격자)
 *   3. 목록 그리드     등록현황
 *   4. 상세 그리드     목록에서 선택한 구매요청의 품목
 *
 *   5. 구매요청 팝업   구매요청번호 클릭 시 상세조회(본인의 작성중 건은 수정·구매요청 가능),
 *                     [신규등록] 클릭 시 등록 (PurchaseRequestPopup.tsx)
 *
 * [조회] 검색조건을 Zod로 검증(schema.ts) → 통과하면 그 조건으로 목록 API 호출.
 *   구매요청일자는 필수이며 1년 이내, 시작일 <= 종료일.
 * [초기화] 검색조건을 기본값(schema.ts의 defaultSearch)으로 되돌린다. 목록은 그대로.
 * [신규등록] 등록 팝업을 연다. 회사는 지금 검색조건에 선택된 회사로 고정된다.
 *   저장하면 목록이 자동으로 다시 조회된다 (api.ts의 useSavePurchaseRequest 참고).
 * [엑셀다운로드] 각 그리드 우측 상단의 공통 버튼(ExcelDownloadButton)이 그리드에 보이는 그대로 내려받는다.
 *
 * [모듈 store] 확정한 검색조건·선택한 행·열린 팝업과 그 기능(조회, 팝업 열기/닫기)은
 *   구매요청 모듈 store(store.ts)에 있다. 팝업 등 하위 컴포넌트가 props 없이 직접 꺼내 쓴다.
 *   이 화면은 useModuleScreen()으로 "열려 있음"을 알린다 → 모듈 탭이 모두 닫히면 store가 초기화된다.
 * [MDI 탭 상태 유지] 다른 탭으로 이동해도 이 컴포넌트는 숨겨질 뿐 사라지지 않으므로
 *   입력한 검색조건·선택한 행이 그대로 유지된다 (app/layout/MdiContent.tsx 참고).
 */
import { useRef } from 'react';
import { App, Button } from 'antd';
import { PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { PageHeader } from '../../../app/page/PageHeader';
import { ExcelDownloadButton } from '../../../app/page/ExcelDownloadButton';
import { SearchPanel } from '../../../shared/page/SearchPanel';
import { SectionHeader } from '../../../shared/page/SectionHeader';
import { FormInput } from '../../../shared/form/FormInput';
import { FormCodeSelect } from '../../../shared/form/FormCodeSelect';
import { FormDateRange } from '../../../shared/form/FormDateRange';
import { StdGrid, type StdGridHandle } from '../../../shared/grid/StdGrid';
import type { PurchaseRequest, PurchaseRequestItem } from '../../../shared/api/generated/model';
import { usePurchaseRequestItems, usePurchaseRequests } from './api';
import { ITEM_FIXED_COLS, itemColumns, REQUEST_FIXED_COLS, requestColumns } from './columns';
import { defaultSearch, PurchaseRequestSearchSchema, type PurchaseRequestSearch } from './schema';
import { PurchaseRequestPopup } from './PurchaseRequestPopup';
import { usePurchaseRequestStore } from './store';

// React.lazy로 불러오는 화면은 default export가 필요하다 (app/screens.tsx 참고)
export default function PurchaseRequestRegistList() {
  usePurchaseRequestStore.useModuleScreen();
  const { message } = App.useApp();

  // [모듈 store 읽기] selector로 필요한 값·기능만 하나씩 구독한다 (값이 바뀐 것만 다시 그림. authStore.ts 참고)
  // [입력 중인 조건 vs 조회한 조건] 폼 값은 입력할 때마다 바뀌지만, 목록은 [조회]로 "확정한" 조건(search)으로만 조회한다.
  //   화면을 처음 열면 store의 처음 조건(기본값)으로 바로 조회된다.
  const search = usePurchaseRequestStore((s) => s.search);
  const selectedPrNo = usePurchaseRequestStore((s) => s.selectedPrNo);
  const applySearch = usePurchaseRequestStore((s) => s.applySearch);
  const selectPrNo = usePurchaseRequestStore((s) => s.selectPrNo);
  const openNew = usePurchaseRequestStore((s) => s.openNew);
  const openDetail = usePurchaseRequestStore((s) => s.openDetail);

  // 검색조건 입력칸은 확정된 조건(store)에서 시작한다 → 같은 모듈의 다른 화면에서 조회했던 조건이 그대로 보인다
  const { control, handleSubmit, reset, getValues } = useForm<PurchaseRequestSearch>({
    resolver: zodResolver(PurchaseRequestSearchSchema),
    defaultValues: search,
  });
  const { data: requests = [], isFetching } = usePurchaseRequests(search);

  // [handleSubmit(성공 시 함수, 실패 시 함수)] RHF가 Zod 스키마로 검증한 뒤 결과에 따라 둘 중 하나를 호출한다.
  //   검증에 실패하면 각 입력칸 아래에 오류 문구가 표시되고, 첫 번째 오류는 알림 메시지로도 보여 준다.
  const onSearch = handleSubmit(
    // 통과한 조건을 store에 확정 (같은 조건이면 다시 조회 — store.ts의 applySearch 참고)
    applySearch,
    (errors) => {
      // Object.values(errors)[0]?.message: 첫 번째 오류 항목의 문구
      const first = Object.values(errors)[0]?.message;
      // key를 주면 같은 key의 메시지는 쌓이지 않고 하나로 교체된다 (연속 클릭 시 중복 방지)
      if (first) message.warning({ key: 'purchase-request-search', content: first });
    },
  );

  // [파생 값] 선택한 행이 조회 결과에 없으면(새로 조회한 경우 등) 첫 번째 행을 선택된 것으로 본다.
  // 이렇게 계산할 수 있는 값은 별도 state로 만들지 않는다 (state를 맞추는 useEffect가 필요 없어짐).
  const prNo = requests.some((r) => r.prNo === selectedPrNo) ? selectedPrNo : requests[0]?.prNo;
  const { data: items = [] } = usePurchaseRequestItems(prNo);

  // 엑셀다운로드 버튼이 그리드에 명령할 수 있도록 각 그리드에 ref를 연결한다 (StdGrid.tsx 상단 참고)
  const requestGridRef = useRef<StdGridHandle<PurchaseRequest>>(null);
  const itemGridRef = useRef<StdGridHandle<PurchaseRequestItem>>(null);

  return (
    <>
      {/* <>...</> (Fragment): 불필요한 div 없이 여러 요소를 묶어 반환할 때 사용 */}
      <PageHeader
        actions={
          <>
            {/* getValues('company'): 지금 검색조건 칸에 선택된 회사 ([조회]를 누르지 않았어도 화면에 보이는 값) */}
            <Button type="primary" icon={<PlusOutlined />} onClick={() => openNew(getValues('company'))}>
              신규등록
            </Button>
            <Button icon={<SearchOutlined />} loading={isFetching} onClick={onSearch}>
              조회
            </Button>
            {/* [reset(값)] RHF 폼 전체를 주어진 값으로 되돌리고 검증 오류 표시도 지운다.
                defaultSearch()를 다시 호출해 요청일자도 "지금" 기준 최근 1개월로 계산한다.
                검색조건만 되돌리며, 목록은 [조회]를 눌러야 새로 조회된다. */}
            <Button icon={<ReloadOutlined />} onClick={() => reset(defaultSearch())}>
              초기화
            </Button>
          </>
        }
      />

      {/* 입력칸에서 Enter를 눌러도 조회 */}
      <SearchPanel onSearch={onSearch}>
        <FormCodeSelect name="company" control={control} label="회사" groupCode="COMPANY" />
        {/* required: 항목명 앞에 * 표시 (검증 규칙은 schema.ts) */}
        <FormDateRange name="reqDate" control={control} label="구매요청일자" required />
        <FormCodeSelect name="prStatus" control={control} label="구매요청상태" groupCode="PR_STATUS" allOption />
        <FormCodeSelect name="itemType" control={control} label="품목구분" groupCode="ITEM_TYPE" allOption />
        <FormCodeSelect name="reqType" control={control} label="요청구분" groupCode="REQ_TYPE" allOption />
        <FormInput name="requester" control={control} label="구매요청자" />
        <FormInput name="reqDept" control={control} label="요청부서" />
        <FormInput name="buyer" control={control} label="구매담당자" />
        <FormInput name="prNo" control={control} label="구매요청번호" />
        <FormInput name="prName" control={control} label="구매요청명" />
        <FormInput name="itemName" control={control} label="품목명" />
        <FormCodeSelect
          name="approvalStatus"
          control={control}
          label="결재상태"
          groupCode="APPROVAL_STATUS"
          allOption
        />
      </SearchPanel>

      <SectionHeader
        title="등록현황"
        count={requests.length}
        // 파일명: 메뉴명-그리드명YYYYMMDD.xlsx (ExcelDownloadButton.tsx 참고)
        extra={<ExcelDownloadButton gridRef={requestGridRef} gridName="등록현황" />}
      />
      <StdGrid
        ref={requestGridRef}
        gridId="purchase.request.register.list" // 개인화 설정 저장 키: '<menuId>.<그리드 이름>'
        columns={requestColumns}
        rows={requests}
        fixedColCount={REQUEST_FIXED_COLS}
        height={260}
        // 행 선택이 바뀌면 그 구매요청번호를 store에 저장 → 품목 조회가 자동으로 다시 실행됨
        onCurrentRowChange={(row) => selectPrNo(row?.prNo)}
        // 구매요청번호(link 열)를 클릭하면 상세조회 팝업을 연다
        onLinkClick={(row) => openDetail(row.prNo)}
      />

      <div style={{ height: 14 }} />
      <SectionHeader
        title="구매요청품목"
        count={items.length}
        extra={<ExcelDownloadButton gridRef={itemGridRef} gridName="구매요청품목" />}
      />
      <StdGrid
        ref={itemGridRef}
        gridId="purchase.request.register.items"
        columns={itemColumns}
        rows={items}
        fixedColCount={ITEM_FIXED_COLS}
        height={180}
      />

      {/* 팝업은 store의 popup 값이 있을 때 열린다. 열기/닫기·대상은 팝업이 store에서 직접 읽는다 */}
      <PurchaseRequestPopup />
    </>
  );
}
