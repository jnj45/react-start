/**
 * 전체 메뉴 샘플데이터 (MSW 전용)
 * 출처: ref/업무화면레이아웃.pptx 슬라이드 2(Menu Map) + 슬라이드 4(시스템관리의 서버관리·위젯관리)
 *
 * menuId와 path는 영문 키를 이어 붙여 자동으로 만든다.
 *   ['purchase', 'request', 'register'] → menuId 'purchase.request.register', path '/purchase/request/register'
 */
import type { MenuNode } from '../../shared/api/generated/model';

// [키, 메뉴명, 하위메뉴?] 형태의 간단한 정의. 하위메뉴가 없으면 화면(말단) 메뉴다.
type MenuDef = [key: string, name: string, children?: MenuDef[]];

function build(defs: MenuDef[], parentKeys: string[] = []): MenuNode[] {
  return defs.map(([key, menuName, children]) => {
    const keys = [...parentKeys, key];
    const menuId = keys.join('.');
    return children
      ? { menuId, menuName, children: build(children, keys) }
      : { menuId, menuName, path: '/' + keys.join('/') };
  });
}

/** 관리자(ADMIN)만 볼 수 있는 1단계 메뉴 */
export const ADMIN_ONLY_MENU_IDS = ['system'];

export const allMenus: MenuNode[] = build([
  [
    'master',
    '기준정보',
    [
      [
        'item',
        '품목관리',
        [
          ['master', '품목마스터현황'],
          ['category', '품목카테고리현황'],
          ['cart', '품목장바구니 관리'],
        ],
      ],
      [
        'vendor',
        '협력사관리',
        [
          ['list', '협력사등록현황'],
          ['join', '협력사가입신청현황'],
        ],
      ],
      [
        'sourcing',
        '소싱그룹관리',
        [
          ['list', '소싱그룹등록현황'],
          ['mapping', '소싱그룹맵핑현황'],
        ],
      ],
    ],
  ],
  [
    'purchase',
    '구매요청',
    [
      ['request', '구매요청', [['register', '구매요청등록']]],
      [
        'receipt',
        '구매요청접수',
        [
          ['receive', '구매요청접수'],
          ['bulk-order', '일괄발주품의'],
        ],
      ],
      ['progress', '구매진행현황', [['by-item', '품목별 구매진행현황']]],
    ],
  ],
  [
    'quote',
    '견적관리',
    [
      ['request', '견적요청및접수', [['status', '견적요청 및 접수현황']]],
      ['rfi', 'RFI', [['request', 'RFI요청및접수']]],
    ],
  ],
  [
    'bid',
    '전자입찰',
    [
      ['progress', '입찰진행', [['notice', '입찰공고현황']]],
      ['opening', '개찰', [['status', '개찰진행현황']]],
      ['award', '낙찰', [['status', '낙찰현황']]],
      ['estimate', '예가관리', [['status', '예정가격현황']]],
      ['tech', '기술평가', [['request', '기술평가요청현황']]],
    ],
  ],
  [
    'contract',
    '전자계약',
    [
      ['progress', '계약진행', [['status', '계약진행현황']]],
      [
        'complete',
        '계약완료',
        [
          ['status', '계약완료현황'],
          ['guarantee', '계약보증현황'],
        ],
      ],
      ['form', '계약서식', [['manage', '계약서식 관리']]],
    ],
  ],
  [
    'order',
    '발주/납품',
    [
      ['po', '발주', [['status', '발주현황']]],
      [
        'delivery',
        '납품',
        [
          ['status', '납품예정 및 납품현황'],
          ['undelivered', '협력사 품목별 미납현황'],
        ],
      ],
    ],
  ],
  [
    'receiving',
    '검수/입고관리',
    [
      ['inspection', '검수', [['request', '검수요청현황']]],
      ['inbound', '입고', [['status', '입고현황']]],
      ['return', '반품', [['request', '반품요청현황']]],
    ],
  ],
  [
    'settlement',
    '정산 및 세금계산서',
    [
      ['progress-payment', '기성관리', [['request', '기성신청현황']]],
      [
        'tax-invoice',
        '전자세금계산서',
        [
          ['target', '세금계산서발행대상'],
          ['statement', '거래명세서발행현황'],
          ['purchase', '매입세금계산서발행'],
        ],
      ],
    ],
  ],
  [
    'stats',
    '통계/실적',
    [
      ['by-manager', '담당자별 구매현황'],
      ['by-item-group', '품목군별 구매현황'],
      ['by-period', '기간별 구매현황'],
      ['by-vendor', '협력사별 구매현황'],
    ],
  ],
  [
    'approval',
    '내부결재',
    [
      ['drafts', '기안함'],
      ['inbox', '결재함'],
    ],
  ],
  [
    'evaluation',
    '협력사평가',
    [
      [
        'criteria',
        '평가기준관리',
        [
          ['group', '평가그룹관리'],
          ['item', '평가항목관리'],
          ['sheet', '평가시트관리'],
        ],
      ],
      [
        'execution',
        '평가수행관리',
        [
          ['request', '평가요청'],
          ['perform', '평가수행'],
          ['result', '평가결과조회'],
        ],
      ],
    ],
  ],
  [
    'community',
    '커뮤니티',
    [
      ['notice', '공지사항'],
      ['archive', '자료실'],
      ['board', '게시판'],
      ['notifications', '알림 목록'],
    ],
  ],
  [
    'system',
    '시스템관리',
    [
      [
        'basic',
        '기본정보관리',
        [
          ['code', '코드관리'],
          ['menu', '메뉴관리'],
          ['user', '사용자관리'],
          ['company', '회사관리'],
          ['vendor', '협력사관리'],
          ['board', '게시판관리'],
          ['approval-doc', '결재문서관리'],
          ['i18n', '다국어관리'],
          ['manual', '매뉴얼관리'],
          ['message', '메시지관리'],
        ],
      ],
      [
        'auth',
        '권한관리',
        [
          ['role', '권한관리'],
          ['dept-role', '부서권한관리'],
          ['role-menu', '권한별메뉴관리'],
        ],
      ],
      [
        'log',
        '로그관리',
        [
          ['login', '로그인로그'],
          ['web', '웹로그'],
          ['download', '다운로드로그'],
        ],
      ],
      [
        'batch',
        '배치관리',
        [
          ['job', '배치관리'],
          ['log', '배치로그'],
        ],
      ],
      [
        'alarm',
        '알림관리',
        [
          ['info', '알림정보'],
          ['status', '알림현황'],
        ],
      ],
      ['server', '서버관리', [['runtime', '런타임반영']]],
      [
        'widget',
        '위젯관리',
        [
          ['master', '위젯마스터관리'],
          ['todo-master', '위젯 TODO 마스터관리'],
        ],
      ],
    ],
  ],
  [
    'ai',
    'AI 지원업무',
    [
      ['quote-analysis', '견적분석', [['compare', '견적 AI 분석 비교']]],
      [
        'contract-check',
        '계약검증',
        [
          ['verify', '계약 검증'],
          ['law-sync', '계약 검증(법령동기화, 챗봇)'],
        ],
      ],
      ['delivery', '납기관리', [['risk', '납기 리스크 관리']]],
    ],
  ],
]);
