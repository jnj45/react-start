/**
 * 메시지관리 그리드 열 정의 (StdColumn 형식은 shared/grid/StdGrid.tsx 참고)
 *
 * 입력 가능 열
 *   - 새 행(아직 저장 전): 메시지코드·메시지언어·메시지컨텐츠·사용여부
 *   - 기존 행: 메시지컨텐츠·사용여부만 (코드·언어는 바꿀 수 없음)
 *   → editable에 함수를 주면 StdGrid가 행마다 입력 가능 여부를 판단한다
 */
import type { StdColumn, StdOption } from '../../../shared/grid/StdGrid';
import type { MessageRow } from './types';

/** 아직 저장하지 않은 새 행인지 (메시지 ID는 저장할 때 서버가 매긴다) */
export const isNewMessage = (row: MessageRow) => row.messageId === null;

/** 사용여부 콤보 (공통코드가 아닌 고정 목록) */
export const USE_YN_OPTIONS: StdOption[] = [
  { value: 'Y', label: '사용' },
  { value: 'N', label: '미사용' },
];

export const messageColumns: StdColumn<MessageRow>[] = [
  { name: 'messageCode', header: '메시지코드', width: 100, editable: isNewMessage, required: true },
  // codeGroup + editable: 사용 중인 언어 코드 중에서 고르는 콤보 (화면에는 '한국어'처럼 코드명 표시)
  {
    name: 'messageLang',
    header: '메시지언어',
    width: 90,
    codeGroup: 'LANGUAGE',
    editable: isNewMessage,
    required: true,
  },
  { name: 'messageContent', header: '메시지컨텐츠', width: 480, align: 'left', editable: true, required: true },
  { name: 'useYn', header: '사용여부', width: 80, options: USE_YN_OPTIONS, editable: true, required: true },
  { name: 'updatedBy', header: '수정자', width: 90 },
  { name: 'updatedAt', header: '수정일시', width: 140 },
];
