/**
 * 품목검색 공통팝업 (여러 업무 화면에서 품목을 고를 때 사용)
 *
 * 사용 예)
 *   const [open, setOpen] = useState(false);
 *   <ItemSearchPopup open={open} onClose={() => setOpen(false)} onSelect={(items) => ...선택한 품목 처리} />
 *
 * 구성: 800 x 600 팝업 / 검색조건(품목코드·품목명) / 결과 그리드(체크박스 선택)
 *   - 팝업을 열면 전체 품목을 바로 조회한다. 조건을 넣고 [조회](검색조건 맨 우측) 또는 Enter로 다시 조회.
 *   - 체크한 품목을 [선택](그리드 우측 상단)으로 넘기고 팝업을 닫는다.
 *
 * [열릴 때만 내용 컴포넌트를 그리기] open이 false면 아무것도 그리지 않는다.
 *   내용 컴포넌트(ItemSearchContent)가 새로 만들어지므로 검색조건·결과가 매번 초기 상태로 시작한다.
 *   [조회]·[선택] 버튼이 그리드(ref)·조회 상태를 써야 해서 StdPopup을 내용 컴포넌트 안에서 그린다.
 */
import { useRef, useState } from 'react';
import { App, Button } from 'antd';
import { CheckOutlined, SearchOutlined } from '@ant-design/icons';
import { useForm } from 'react-hook-form';
import { StdPopup } from '../../../shared/popup/StdPopup';
import { ExcelDownloadButton } from '../../../app/page/ExcelDownloadButton';
import { SearchPanel } from '../../../shared/page/SearchPanel';
import { SectionHeader } from '../../../shared/page/SectionHeader';
import { FormInput } from '../../../shared/form/FormInput';
import { StdGrid, type StdColumn, type StdGridHandle } from '../../../shared/grid/StdGrid';
import { useItems } from './api';
import type { Item } from '../../../shared/api/generated/model';
import type { ItemSearch } from './types';

const POPUP_WIDTH = 800;
const POPUP_HEIGHT = 600;

/** 검색결과 열. 선택(체크박스)은 StdGrid의 checkBar로 표시 */
const itemColumns: StdColumn<Item>[] = [
  { name: 'itemCode', header: '품목코드', width: 80 },
  { name: 'itemName', header: '품목명', width: 150, align: 'left' },
  { name: 'spec', header: '규격', width: 130, align: 'left' },
  { name: 'reqUnit', header: '신청단위', width: 65 },
  { name: 'orderUnit', header: '발주단위', width: 65 },
  { name: 'minOrderQty', header: '최소발주수량', width: 85, align: 'right', type: 'number' },
  { name: 'orderConvQty', header: '발주환산수량', width: 85, align: 'right', type: 'number' },
];

const emptySearch: ItemSearch = { itemCode: '', itemName: '' };

type Props = {
  open: boolean;
  onClose: () => void;
  /** [선택]을 누르면 체크한 품목들을 전달한다 (그 뒤 팝업은 자동으로 닫힘) */
  onSelect: (items: Item[]) => void;
};

export function ItemSearchPopup({ open, onClose, onSelect }: Props) {
  // 조건부 렌더링: open이 true일 때만 내용을 그린다
  return open ? <ItemSearchContent onClose={onClose} onSelect={onSelect} /> : null;
}

function ItemSearchContent({ onClose, onSelect }: Omit<Props, 'open'>) {
  const { message } = App.useApp();
  // 검색조건 2개뿐이고 검증할 내용이 없어 Zod 스키마는 쓰지 않는다
  const { control, handleSubmit } = useForm<ItemSearch>({ defaultValues: emptySearch });
  const [search, setSearch] = useState<ItemSearch>(emptySearch);
  const { data: items = [], isFetching, refetch } = useItems(search);
  // [useRef + StdGridHandle] 체크한 행을 꺼내기 위해 그리드에 연결 (StdGrid.tsx 상단 참고)
  const gridRef = useRef<StdGridHandle<Item>>(null);

  // 조건이 같으면 queryKey도 같아 자동 재조회가 안 되므로 직접 refetch (PurchaseRequestRegistList.tsx와 같은 방식)
  const onSearch = handleSubmit((values) => {
    if (JSON.stringify(values) === JSON.stringify(search)) void refetch();
    else setSearch(values);
  });

  const onConfirm = () => {
    const checked = gridRef.current?.getCheckedRows() ?? [];
    if (checked.length === 0) {
      message.warning({ key: 'item-search', content: '선택한 품목이 없습니다.' });
      return;
    }
    onSelect(checked);
    onClose();
  };

  return (
    <StdPopup open title="품목검색" width={POPUP_WIDTH} height={POPUP_HEIGHT} onClose={onClose}>
      {/* [조회]는 검색조건 영역 맨 우측, [선택]은 그리드 우측 상단(SectionHeader의 extra) */}
      <SearchPanel
        onSearch={onSearch}
        actions={
          <Button icon={<SearchOutlined />} loading={isFetching} onClick={onSearch}>
            조회
          </Button>
        }
      >
        <FormInput name="itemCode" control={control} label="품목코드" />
        <FormInput name="itemName" control={control} label="품목명" />
      </SearchPanel>
      <SectionHeader
        title="검색결과"
        count={items.length}
        extra={
          <>
            {/* 공통팝업이라 파일명의 메뉴명은 이 팝업을 연 화면의 메뉴명이 된다 (ExcelDownloadButton.tsx 참고) */}
            <ExcelDownloadButton gridRef={gridRef} gridName="품목검색결과" />
            <Button type="primary" icon={<CheckOutlined />} onClick={onConfirm}>
              선택
            </Button>
          </>
        }
      />
      <StdGrid
        ref={gridRef}
        gridId="common.item-search.list" // 공통팝업은 메뉴가 없으므로 'common.<팝업>.<그리드>'
        columns={itemColumns}
        rows={items}
        height={390}
        checkBar
      />
    </StdPopup>
  );
}
