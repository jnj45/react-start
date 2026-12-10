/**
 * 데이터를 받는 동안 영역 가운데에 표시하는 로딩 아이콘 (화면·팝업 본문 공통)
 * 사용 예) if (query.isPending) return <PageLoading />;
 */
import { Spin } from 'antd';
import './page.css';

export function PageLoading() {
  return <Spin className="page-loading" />;
}
