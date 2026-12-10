/** 아직 구현되지 않은 메뉴를 열었을 때 보여주는 화면 (제목 줄·즐겨찾기는 동작) */
import { Empty } from 'antd';
import { PageHeader } from './PageHeader';

export function ComingSoonPage() {
  return (
    <>
      <PageHeader />
      <Empty style={{ marginTop: 80 }} description="화면 준비중입니다." />
    </>
  );
}
