/**
 * 메시지관리 화면 (메뉴: 시스템관리 > 기본정보관리 > 메시지관리, 관리자 전용)
 *
 * 화면 구성 (업무 화면 표준 구조는 PurchaseRequestRegistList.tsx 참고)
 *   1. PageHeader     [조회] [초기화]
 *   2. SearchPanel    메시지코드·메시지컨텐츠 (둘 다 선택, 부분 일치)
 *   3. 메시지 그리드   [추가] [삭제] [저장] [캐쉬 리프레쉬] [엑셀다운로드]
 *
 * [편집 그리드] 조회한 메시지를 처음 값으로 그리드에서 바로 고치고, [저장]으로 한 번에 등록·수정한다.
 *   - [추가]: 첫 행에 새 행 (사용여부 Y, 언어 ko). 새 행은 모든 입력 열을 입력할 수 있다
 *   - 기존 행: 메시지컨텐츠·사용여부만 수정 가능 (columns.ts)
 *   - 체크박스: 새 행만 체크 가능 → [삭제]는 체크한 새 행을 그리드에서 뺀다 (기존 메시지는 삭제하지 않음)
 *   - [저장]: 새 행(등록)과 바뀐 기존 행(수정)을 POST /messages 한 번으로 저장. 처리 순서는 onSave 참고
 *   - [캐쉬 리프레쉬]: 서버의 메시지 캐시를 DB 기준으로 다시 읽는다
 *   - [엑셀다운로드]: 그리드에 보이는 그대로 내려받는다 (입력 중인 값 포함. app/page/ExcelDownloadButton.tsx)
 *   - 저장하지 않은 변경이 있는 채로 [조회]하면 확인창을 띄운다 (확인 → 변경사항을 버리고 조회)
 *   - 서버 오류는 응답의 message를 그대로 알린다
 *
 * [조회 결과 → 그리드 행] 조회 결과(서버 데이터)는 TanStack Query가 갖고, 그리드에서 고치는 중인 행은
 *   이 화면의 state(rows)로 둔다. 조회 결과가 새로 오면(조회·저장 후 재조회) rows를 그 값으로 되돌린다.
 */
import { useEffect, useRef, useState } from 'react';
import { App, Button } from 'antd';
import {
  DeleteOutlined,
  PlusOutlined,
  ReloadOutlined,
  SaveOutlined,
  SearchOutlined,
  SyncOutlined,
} from '@ant-design/icons';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { PageHeader } from '../../../app/page/PageHeader';
import { ExcelDownloadButton } from '../../../app/page/ExcelDownloadButton';
import { SearchPanel } from '../../../shared/page/SearchPanel';
import { SectionHeader } from '../../../shared/page/SectionHeader';
import { FormInput } from '../../../shared/form/FormInput';
import { StdGrid, type StdGridHandle } from '../../../shared/grid/StdGrid';
import { getErrorMessage } from '../../../shared/api/client';
import type { Message, SaveMessage } from '../../../shared/api/generated/model';
import { useMessages, useRefreshMessageCache, useSaveMessages } from './api';
import { isNewMessage, messageColumns } from './columns';
import { defaultMessageSearch, MessageRowSchema, MessageSearchSchema, type MessageSearch } from './schema';
import { useMessageStore } from './store';
import type { MessageRow } from './types';

/** 알림 key: 같은 key의 알림은 쌓이지 않고 하나로 교체된다 */
const MSG_KEY = 'system-message';

/** 조회한 메시지 → 그리드 행 (그리드에 필요한 필드만) */
const toRow = (m: Message): MessageRow => ({
  messageId: m.messageId,
  messageCode: m.messageCode,
  messageLang: m.messageLang,
  messageContent: m.messageContent,
  useYn: m.useYn,
  updatedBy: m.updatedBy,
  updatedAt: m.updatedAt,
});

/** [추가]로 만드는 새 행 */
const newRow = (): MessageRow => ({
  messageId: null,
  messageCode: '',
  messageLang: 'ko',
  messageContent: '',
  useYn: 'Y',
  updatedBy: '',
  updatedAt: '',
});

export default function MessageList() {
  useMessageStore.useModuleScreen();
  const { message, modal } = App.useApp();
  const search = useMessageStore((s) => s.search);
  const applySearch = useMessageStore((s) => s.applySearch);

  const { control, handleSubmit, reset } = useForm<MessageSearch>({
    resolver: zodResolver(MessageSearchSchema),
    defaultValues: search,
  });
  const { data, isFetching, error } = useMessages(search);
  const save = useSaveMessages();
  const refreshCache = useRefreshMessageCache();

  // 그리드에서 고치는 중인 행. 조회 결과(data)가 바뀌면 그 값으로 되돌린다
  // [렌더링 중 state 조정] useEffect로 맞추면 한 번 옛 값으로 그린 뒤 다시 그리므로, 렌더링 중에 비교해 바로 바꾼다
  //   (StdGrid.tsx의 prevRows와 같은 방식. React 공식 문서 "You Might Not Need an Effect" 참고)
  const [rows, setRows] = useState<MessageRow[]>([]);
  const [prevData, setPrevData] = useState<Message[]>();
  if (data !== prevData) {
    setPrevData(data);
    setRows((data ?? []).map(toRow));
  }

  const gridRef = useRef<StdGridHandle<MessageRow>>(null);
  /** [추가] 직후 새 행의 첫 셀로 커서를 옮기기 위한 표시 (값이 바뀌어도 다시 그릴 필요가 없어 ref) */
  const focusNewRow = useRef(false);

  // 행 배열이 그리드에 반영된 뒤(렌더링 후) 커서 이동
  useEffect(() => {
    if (!focusNewRow.current) return;
    focusNewRow.current = false;
    gridRef.current?.focusCell(0, 'messageCode');
  }, [rows]);

  // 목록 조회 실패(권한 없음 등)는 서버가 보낸 문구를 그대로 알린다. error가 바뀔 때만 실행
  useEffect(() => {
    if (error) message.error({ key: MSG_KEY, content: getErrorMessage(error) });
  }, [error, message]);

  /** 기존 행 중 메시지컨텐츠·사용여부가 조회한 값과 달라진 행인지 */
  const isModified = (row: MessageRow) => {
    if (isNewMessage(row)) return false;
    const original = data?.find((m) => m.messageId === row.messageId);
    return !!original && (original.messageContent !== row.messageContent || original.useYn !== row.useYn);
  };

  /** 저장하지 않은 변경(새 행 또는 수정한 행)이 있는지 */
  const hasChanges = (current: MessageRow[]) => current.some((r) => isNewMessage(r) || isModified(r));

  // [조회] 입력 중인 셀을 확정한 뒤 변경사항이 있으면 확인창 → [확인]이면 변경사항을 버리고 조회
  //   handleSubmit(...)()은 클릭했을 때 만들어 바로 실행한다 (gridRef를 읽는 함수라 렌더링 중에 만들지 않음 — React 규칙)
  const onSearch = () =>
    void handleSubmit(async (values) => {
      const current = gridRef.current?.commit() ?? rows;
      if (hasChanges(current)) {
        const confirmed = await modal.confirm({
          title: '저장하지 않은 변경사항이 있습니다. 조회하시겠습니까?',
          okText: '확인',
          cancelText: '취소',
        });
        if (!confirmed) return;
      }
      // 조회 결과가 새 배열로 오면(api.ts의 structuralSharing: false) 위의 data 비교로 rows가 되돌려진다
      applySearch(values);
    })();

  const addRow = () => {
    const current = gridRef.current?.commit() ?? rows;
    focusNewRow.current = true;
    setRows([newRow(), ...current]); // 새 행을 맨 앞에 붙인 새 배열
  };

  /** 체크한 행(새 행만 체크 가능)을 그리드에서 뺀다 */
  const removeRows = () => {
    const current = gridRef.current?.commit() ?? rows;
    const checked = gridRef.current?.getCheckedRows() ?? [];
    if (checked.length === 0) {
      message.warning({ key: MSG_KEY, content: '삭제할 행을 선택하세요.' });
      return;
    }
    setRows(current.filter((r) => !checked.includes(r)));
  };

  /**
   * [저장] 처리 순서
   *   1) 입력 중인 셀 확정 (StdGridHandle.commit)
   *   2) 새 행·수정한 행이 없으면 '변경사항이 없습니다.'
   *   3) 그 행들을 MessageRowSchema로 검증 → 실패하면 알림 + 그 셀로 이동
   *   4) 확인창 '저장하시겠습니까?' → [확인]이면
   *   5) 새 행·수정 행을 한 번에 저장 (api.ts의 useSaveMessages) → 성공 알림, 목록 재조회 / 실패 시 서버 문구 알림
   */
  const onSave = async () => {
    const current = gridRef.current?.commit() ?? rows;

    // 저장할 행 (그리드 순서 그대로). 새 행은 messageId를 빼고 보낸다 → 서버가 등록으로 처리
    const targets: SaveMessage[] = [];
    for (const [index, row] of current.entries()) {
      if (!isNewMessage(row) && !isModified(row)) continue;
      const result = MessageRowSchema.safeParse(row);
      if (!result.success) {
        const issue = result.error.issues[0];
        message.warning({ key: MSG_KEY, content: `${index + 1}행: ${issue.message}` });
        gridRef.current?.focusCell(index, String(issue.path[0]));
        return;
      }
      // result.data: 검증을 통과한(앞뒤 공백을 지운) 값
      // [조건부 객체 펼치기] messageId가 있을 때만 { messageId } 를 넣는다 (null이면 아무것도 안 들어감)
      targets.push({ ...(row.messageId !== null && { messageId: row.messageId }), ...result.data });
    }
    if (targets.length === 0) {
      message.info({ key: MSG_KEY, content: '변경사항이 없습니다.' });
      return;
    }

    const confirmed = await modal.confirm({ title: '저장하시겠습니까?', okText: '확인', cancelText: '취소' });
    if (!confirmed) return;
    try {
      // 건수는 서버가 실제로 등록·수정한 결과 (MessageSaveResponse)
      const { createdCount, updatedCount } = await save.mutateAsync(targets);
      message.success({
        key: MSG_KEY,
        content: `저장되었습니다. (등록 ${createdCount}건, 수정 ${updatedCount}건)`,
      });
    } catch (e) {
      message.error({ key: MSG_KEY, content: getErrorMessage(e) });
    }
  };

  const onRefreshCache = async () => {
    try {
      await refreshCache.mutateAsync();
      message.success({ key: MSG_KEY, content: '메시지 캐시를 갱신했습니다.' });
    } catch (e) {
      message.error({ key: MSG_KEY, content: getErrorMessage(e) });
    }
  };

  return (
    <>
      <PageHeader
        actions={
          <>
            <Button type="primary" icon={<SearchOutlined />} loading={isFetching} onClick={onSearch}>
              조회
            </Button>
            {/* 검색조건만 되돌린다. 목록은 [조회]를 눌러야 새로 조회된다 */}
            <Button icon={<ReloadOutlined />} onClick={() => reset(defaultMessageSearch())}>
              초기화
            </Button>
          </>
        }
      />

      <SearchPanel onSearch={onSearch}>
        <FormInput name="messageCode" control={control} label="메시지코드" />
        <FormInput name="messageContent" control={control} label="메시지컨텐츠" />
      </SearchPanel>

      <SectionHeader
        title="메시지목록"
        count={rows.length}
        extra={
          <>
            <Button size="small" icon={<PlusOutlined />} onClick={addRow}>
              추가
            </Button>
            <Button size="small" icon={<DeleteOutlined />} onClick={removeRows}>
              삭제
            </Button>
            <Button size="small" icon={<SaveOutlined />} loading={save.isPending} onClick={onSave}>
              저장
            </Button>
            <Button size="small" icon={<SyncOutlined />} loading={refreshCache.isPending} onClick={onRefreshCache}>
              캐쉬 리프레쉬
            </Button>
            <ExcelDownloadButton gridRef={gridRef} gridName="메시지목록" />
          </>
        }
      />
      <StdGrid
        ref={gridRef}
        gridId="system.basic.message.list" // 개인화 설정 저장 키: '<menuId>.<그리드 이름>'
        columns={messageColumns}
        rows={rows}
        height={520}
        checkBar
        isRowCheckable={isNewMessage} // 새 행만 체크(삭제) 가능
        onRowsChange={setRows} // 셀을 고치면 바뀐 행 배열이 그대로 state에 들어간다
      />
    </>
  );
}
