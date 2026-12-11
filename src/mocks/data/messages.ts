/**
 * 메시지 샘플데이터 (MSW 전용). 백엔드 db/sample/R__sample_data.sql의 공통 메시지와 같은 내용.
 * 목 핸들러(handlers/message.ts)가 이 배열을 직접 고친다 (새로고침하면 처음 값으로 돌아감).
 */
import type { Message } from '../../shared/api/generated/model';

const SAMPLES: [code: string, ko: string, en: string][] = [
  ['COM0001', '저장되었습니다.', 'Saved successfully.'],
  ['COM0002', '등록되었습니다.', 'Registered successfully.'],
  ['COM0003', '수정되었습니다.', 'Updated successfully.'],
  ['COM0004', '삭제되었습니다.', 'Deleted successfully.'],
  ['COM0005', '요청을 실패하였습니다.', 'The request failed.'],
  ['COM0006', '{0}은(는) 필수값입니다.', '{0} is required.'],
  ['COM0007', '{0}은(는) {1}자 이내로 입력하세요.', '{0} must be {1} characters or less.'],
  ['COM0008', '저장하시겠습니까?', 'Do you want to save?'],
  ['COM0009', '삭제하시겠습니까?', 'Do you want to delete?'],
  ['COM0010', '조회된 데이터가 없습니다.', 'No data found.'],
  ['COM0011', '변경된 내용이 없습니다.', 'There are no changes.'],
  ['COM0012', '선택된 행이 없습니다.', 'No rows are selected.'],
  ['COM0013', '{0}건이 저장되었습니다.', '{0} record(s) saved.'],
  ['COM0014', '권한이 없습니다.', 'You do not have permission.'],
  ['COM0015', '처리 중 오류가 발생했습니다. 잠시 후 다시 시도하세요.', 'An error occurred. Please try again later.'],
];

const CREATED_AT = '2026-12-01 09:00:00';

// flatMap: 코드 하나에서 ko·en 두 행을 만들어 한 배열로 펼친다
export const messages: Message[] = SAMPLES.flatMap(([code, ko, en], i) =>
  (
    [
      ['ko', ko],
      ['en', en],
    ] as const
  ).map(([lang, content], j) => ({
    messageId: i * 2 + j + 1,
    messageCode: code,
    messageLang: lang,
    messageContent: content,
    useYn: 'Y',
    createdAt: CREATED_AT,
    createdBy: 'admin',
    updatedAt: CREATED_AT,
    updatedBy: 'admin',
  })),
);
