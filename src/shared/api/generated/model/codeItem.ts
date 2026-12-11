/**
 * react-start API v1 — orval 자동 생성. 직접 수정하지 말고 pnpm api:gen 으로 다시 생성
 */
import type { CodeItemUseYn } from './codeItemUseYn';

export interface CodeItem {
  /** 코드값 */
  code: string;
  /** 코드명 */
  name: string;
  /** 사용여부. N은 새로 선택할 수 없지만 기존 데이터 표시에는 필요 */
  useYn: CodeItemUseYn;
}
