/**
 * 그리드 엑셀다운로드 공통 버튼: 그리드에 "보이는 그대로"(열 숨김·순서·그룹 헤더·코드명·숫자 서식) xlsx로 내려받는다.
 *
 * 사용 예) 그리드 우측 상단(SectionHeader의 extra)에 둔다
 *   const gridRef = useRef<StdGridHandle<Row>>(null);
 *   <SectionHeader title="등록현황" extra={<ExcelDownloadButton gridRef={gridRef} gridName="등록현황" />} />
 *   <StdGrid ref={gridRef} ... />
 *
 * 파일명: "메뉴명-그리드명YYYYMMDD.xlsx" (예: 구매요청등록-등록현황20261214.xlsx)
 *   - 메뉴명은 지금 탭의 메뉴(ScreenContext)에서 자동으로 가져온다. 팝업 안의 그리드도 그 팝업을 연 화면의 메뉴명.
 *   - 그리드명은 보통 SectionHeader의 제목과 같게 준다.
 *
 * [위치] 메뉴 정보(app/menu)를 읽어야 해서 PageHeader처럼 app/page에 둔다 (shared는 app을 import하지 않음).
 *   실제 내보내기는 StdGrid의 exportExcel(StdGridHandle)이 한다.
 */
import { useContext, useState, type RefObject } from 'react';
import { App, Button } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { ScreenContext } from '../menu/screenContext';
import type { StdGridHandle } from '../../shared/grid/StdGrid';

type Props = {
  /** 내려받을 그리드의 ref (StdGrid의 ref와 같은 객체). 엑셀 기능만 쓰므로 행 타입은 상관없다 */
  gridRef: RefObject<Pick<StdGridHandle<object>, 'exportExcel'> | null>;
  /** 파일명에 들어갈 그리드 이름 (보통 SectionHeader 제목) */
  gridName: string;
};

/** "메뉴명-그리드명YYYYMMDD.xlsx". 파일명에 쓸 수 없는 문자(\ / : * ? " < > |)는 _로 바꾼다 */
function excelFileName(menuName: string, gridName: string) {
  const base = [menuName, gridName].filter(Boolean).join('-');
  return `${base}${dayjs().format('YYYYMMDD')}.xlsx`.replace(/[\\/:*?"<>|]/g, '_');
}

export function ExcelDownloadButton({ gridRef, gridName }: Props) {
  const { message } = App.useApp();
  // useCurrentMenu()는 탭 밖이면 오류를 던지므로, 버튼은 useContext로 읽고 없으면 그리드명만 쓴다
  const menu = useContext(ScreenContext);
  const [loading, setLoading] = useState(false);

  const onClick = async () => {
    const grid = gridRef.current;
    if (!grid) return;
    setLoading(true);
    try {
      const done = await grid.exportExcel(excelFileName(menu?.menuName ?? '', gridName));
      if (!done) message.warning({ key: 'excel-download', content: '다운로드할 데이터가 없습니다.' });
    } catch {
      message.error({ key: 'excel-download', content: '엑셀다운로드에 실패하였습니다.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button size="small" icon={<DownloadOutlined />} loading={loading} onClick={onClick}>
      엑셀다운로드
    </Button>
  );
}
