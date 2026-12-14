/**
 * 모든 MSW 핸들러 등록 (main.tsx에서 사용)
 * 새 업무 모듈의 핸들러를 만들면 여기에 펼쳐서 추가한다. 예) [...authHandlers, ...purchaseHandlers]
 * `...배열`(전개 구문): 배열의 요소들을 펼쳐서 새 배열에 넣는다.
 */
import { attachmentHandlers } from './attachment';
import { authHandlers } from './auth';
import { codeHandlers } from './codes';
import { gridSettingsHandlers } from './gridSettings';
import { itemHandlers } from './item';
import { menuHandlers } from './menu';
import { messageHandlers } from './message';
import { purchaseHandlers } from './purchase';

export const handlers = [
  ...authHandlers,
  ...menuHandlers,
  ...codeHandlers,
  ...gridSettingsHandlers,
  ...purchaseHandlers,
  ...itemHandlers,
  ...messageHandlers,
  ...attachmentHandlers,
];
