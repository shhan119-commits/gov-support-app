/* ==========================================================
 * 정부지원사업 데이터
 * - 아래 항목은 "사업 유형 예시"이며, 공고 금액·기간·조건은 반드시 공식 공고에서 확인해야 합니다.
 * - 신규 사업은 PROGRAMS 배열에 같은 형식으로 추가하면 됩니다.
 * - status: pre(예비창업) / run(운영 중) / re(재창업 준비)
 * - industries: '전체' 또는 food / retail / service / tech / build / other
 * - age: 'any' | 'youth'(만 39세 이하) | 'over40'(40세 이상)
 * - purposes: fund / training / marketing / digital / export / tech / hire / restart
 * - requireTraits: 이 중 하나 이상 해당해야 하는 사업
 * - maxYears: 업력 상한(년). maxRevenue: 매출 기준(만 원, 참고용)
 * - smallBiz: true 이면 상시근로자 수 기준 안내를 함께 표시
 * - verified: false 이면 공고 원문을 확인하지 못한 사업이라 결과에서 숨깁니다.
 * - sigungu: 시·군·구 이름(예: '천안'). 있으면 해당 지역 사용자에게만 보입니다.
 * - deadline: 접수 마감일(YYYY-MM-DD). 지나면 결과에서 자동으로 제외됩니다. 없으면 제외하지 않습니다.
 * ========================================================== */

var REGION_LIST = [
  '서울특별시', '부산광역시', '대구광역시', '인천광역시', '광주광역시',
  '대전광역시', '울산광역시', '세종특별자치시', '경기도', '강원특별자치도',
  '충청북도', '충청남도', '전북특별자치도', '전라남도', '경상북도',
  '경상남도', '제주특별자치도'
];

/* ---------- 중앙정부 사업 (중소벤처기업부·고용노동부·금융위원회 등) ---------- */
var CENTRAL_PROGRAMS = [
  {
    id: 'c-retry', level: 'central', name: '재도전 성공패키지', org: '중소벤처기업부 (재도전 창업 지원)',
    summary: '폐업 경험이 있는 분이 다시 사업을 시작할 수 있도록 사업화 자금, 교육, 멘토링을 함께 지원하는 사업 유형입니다.',
    benefit: '사업화 자금, 교육·멘토링, 컨설팅 (금액·기간은 공고 확인)',
    docs: ['사업자등록증 또는 폐업 사실 증명', '사업계획서', '대표자 신분증', '폐업 경위를 확인할 자료'],
    deadline: '2026-05-07',
    notice: '2026년 본 공고(제2026-87호)는 3월 4일 마감, 추가경정예산 공고(제2026-279호)는 5월 7일 마감이었어요. 2026년 12월 1일 검색 기준으로 현재 모집 중인 공고는 확인되지 않았습니다. 재공고 여부는 K-Startup에서 확인하세요.',
    url: 'https://www.mss.go.kr', status: ['re'], industries: ['전체'], regions: ['전국'], age: 'any',
    purposes: ['restart', 'fund', 'training'], smallBiz: false
  },
  {
    id: 'c-pre', level: 'central', name: '예비창업패키지', org: '중소벤처기업부 · 창업진흥원',
    summary: '아직 사업을 시작하지 않은 예비창업자에게 사업화 자금과 창업 교육을 지원하는 대표적인 창업 지원 사업 유형입니다.',
    benefit: '창업 사업화 자금, 창업 교육, 멘토링 (금액·기간은 공고 확인)',
    docs: ['사업계획서', '대표자 신분증', '창업 아이템 증빙 자료'],
    notice: '2026년도 모집공고(제2026-142호, 2월 27일)는 3월 6일부터 접수했고, 이후 수정공고로 기간이 연장되었어요. 최종 마감일은 확인되지 않았으니 K-Startup에서 확인하세요.',
    url: 'https://www.k-startup.go.kr', status: ['pre'], industries: ['전체'], regions: ['전국'], age: 'any',
    purposes: ['fund', 'training'], smallBiz: false
  },
  {
    id: 'c-early', level: 'central', name: '초기창업패키지', org: '중소벤처기업부 · 창업진흥원',
    summary: '창업한 지 얼마 안 된 기업이 시제품 제작, 마케팅, 판로 개척을 할 수 있도록 돕는 사업 유형입니다.',
    benefit: '사업화 자금, 마케팅·판로 지원, 교육 (금액·기간은 공고 확인)',
    docs: ['사업자등록증', '사업계획서', '매출 또는 투자 실적 자료(해당 시)'],
    url: 'https://www.k-startup.go.kr', status: ['pre', 'run'], industries: ['전체'], regions: ['전국'], age: 'any',
    maxYears: 3, purposes: ['fund', 'marketing', 'training'], smallBiz: false
  },
  {
    id: 'c-youth', level: 'central', name: '청년창업사관학교', org: '중소벤처기업부 · 창업진흥원',
    summary: '만 39세 이하 청년 창업자를 대상으로 창업 교육, 사업화 자금, 보육 공간을 함께 지원하는 사업 유형입니다.',
    benefit: '창업 교육, 사업화 자금, 입주 공간 (조건·기간은 공고 확인)',
    docs: ['청년 연령 확인 서류(신분증)', '사업계획서', '사업자등록증(해당 시)'],
    url: 'https://www.k-startup.go.kr', status: ['pre', 'run'], industries: ['전체'], regions: ['전국'], age: 'youth',
    maxYears: 7, purposes: ['fund', 'training'], smallBiz: false
  },
  {
    id: 'c-women', level: 'central', name: '여성기업 지원사업', org: '중소벤처기업부 · 여성기업종합지원센터',
    summary: '여성 대표 기업을 대상으로 판로, 교육, 자금 등을 지원하는 사업 유형입니다. 여성기업 확인 여부를 함께 확인해 주세요.',
    benefit: '판로·마케팅 지원, 교육, 자금 연계 (세부 내용은 공고 확인)',
    docs: ['사업자등록증', '여성기업 확인서(해당 시)', '대표자 신분증'],
    url: 'https://www.wbiz.or.kr', status: ['pre', 'run', 're'], industries: ['전체'], regions: ['전국'], age: 'any',
    requireTraits: ['female'], purposes: ['marketing', 'fund', 'training'], smallBiz: false
  },
  {
    id: 'c-social', level: 'central', name: '사회적기업 육성 지원', org: '고용노동부 · 한국사회적기업진흥원',
    summary: '사회적 가치를 실천하는 기업이 인증을 받고 성장할 수 있도록 교육, 컨설팅, 자금을 지원하는 사업 유형입니다.',
    benefit: '경영 컨설팅, 교육, 인건비·자금 연계 (세부 내용은 공고 확인)',
    docs: ['사업자등록증', '사회적 가치 실천 계획서', '정관 또는 운영 규정'],
    url: 'https://www.moel.go.kr', status: ['pre', 'run'], industries: ['전체'], regions: ['전국'], age: 'any',
    requireTraits: ['social'], purposes: ['training', 'fund', 'hire'], smallBiz: false
  },
  {
    id: 'c-inclusive', verified: false, level: 'central', name: '취약계층·장애인 창업 지원 (유형)', org: '관계 부처 · 창업 지원 기관',
    summary: '장애인, 다문화 가정, 저소득 취약계층이 창업할 때 자금과 교육을 우선 지원하는 사업 유형의 예시입니다.',
    benefit: '창업 교육, 자금 지원, 멘토링 (실제 사업명·조건은 공고 확인)',
    docs: ['사업자등록증 또는 사업계획서', '해당 자격 증명 서류(장애인증 등)', '대표자 신분증'],
    url: 'https://www.mss.go.kr', status: ['pre', 'run', 're'], industries: ['전체'], regions: ['전국'], age: 'any',
    requireTraits: ['disabled', 'multicultural', 'lowincome'], purposes: ['fund', 'training'], smallBiz: false
  },
  {
    id: 'c-debt', level: 'central', name: '소상공인 새출발기금 (채무 조정·재기 지원)', org: '금융위원회 · 관계 기관',
    summary: '영업이 어려워진 소상공인의 대출 부담을 줄이고 다시 일어설 수 있도록 채무 조정과 재기를 돕는 제도입니다.',
    benefit: '채무 조정, 이자 부담 완화 등 (대상·조건은 공고 확인)',
    docs: ['사업자등록증 또는 폐업 사실 증명', '대출 내역서', '소득·매출 증빙 자료'],
    url: 'https://www.fsc.go.kr', status: ['run', 're'], industries: ['전체'], regions: ['전국'], age: 'any',
    purposes: ['restart', 'fund'], smallBiz: true
  },
  {
    id: 'c-export', verified: false, level: 'central', name: '중소기업 수출 지원 (수출 바우처 유형)', org: '중소벤처기업부 · 관계 기관',
    summary: '해외 판로를 열고 싶은 중소기업이 해외 마케팅, 인증, 전시회 참가 등을 바우처로 지원받는 사업 유형입니다.',
    benefit: '해외 마케팅·인증·전시 지원 (금액은 공고 확인)',
    docs: ['사업자등록증', '수출 실적 또는 계획 자료', '제품·서비스 소개 자료'],
    url: 'https://www.mss.go.kr', status: ['run'], industries: ['전체'], regions: ['전국'], age: 'any',
    purposes: ['export', 'marketing'], smallBiz: false
  },
  {
    id: 'c-hire', level: 'central', name: '청년 일자리 도약 장려금 (유형)', org: '고용노동부',
    summary: '청년을 새로 채용하는 사업주에게 인건비 일부를 지원하는 사업 유형입니다. 채용 계획이 있을 때 확인해 보세요.',
    benefit: '청년 채용 인건비 지원 (금액·기간은 고용24 공고 확인)',
    docs: ['사업자등록증', '고용보험 자격 이력 자료', '근로계약서'],
    url: 'https://www.moel.go.kr/news/notice/noticeView.do?bbs_seq=20261000802', status: ['run'], industries: ['전체'], regions: ['전국'], age: 'any',
    purposes: ['hire'], smallBiz: false
  },
  {
    id: 'c-solo', verified: false, level: 'central', name: '1인 창조기업 육성 (유형)', org: '중소벤처기업부',
    summary: '혼자서 창의적인 사업을 하는 분의 디지털 마케팅, 온라인 판로, 교육을 지원하는 사업 유형입니다.',
    benefit: '마케팅·판로 지원, 교육 (세부 내용은 공고 확인)',
    docs: ['사업자등록증', '사업 소개 자료', '매출 또는 판매 실적 자료(해당 시)'],
    url: 'https://www.mss.go.kr', status: ['pre', 'run'], industries: ['전체'], regions: ['전국'], age: 'any',
    purposes: ['marketing', 'digital', 'training'], smallBiz: false
  }
];

/* ---------- 관련기관 사업 (소상공인시장진흥공단·신용보증재단·테크노파크 등) ---------- */
var AGENCY_PROGRAMS = [
  {
    id: 'a-sbiz-fund', level: 'agency', name: '소상공인 정책자금 (경영안정·성장촉진 등)', org: '소상공인시장진흥공단',
    summary: '운영 중인 소상공인이 운전자금과 시설자금을 저금리로 빌릴 수 있도록 돕는 정책자금 유형입니다.',
    benefit: '저금리 운전·시설 자금 (한도·금리는 공고 확인)',
    docs: ['사업자등록증', '최근 매출 증빙(부가세 신고 자료 등)', '재무·대출 현황 자료'],
    deadline: '2026-12-31',
    notice: '2026년 정책자금 융자 5차 변경 공고 접수 기간은 10월 2일부터 12월 31일까지예요. 일부 자금은 예산이 소진되면 먼저 마감될 수 있어요. (2026년 12월 1일 검색 기준)',
    url: 'https://www.sbiz.or.kr', status: ['run', 're'], industries: ['전체'], regions: ['전국'], age: 'any',
    maxRevenue: 100000, purposes: ['fund'], smallBiz: true
  },
  {
    id: 'a-sbiz-smart', level: 'agency', name: '스마트상점 기술 보급 (디지털 전환)', org: '소상공인시장진흥공단',
    summary: '키오스크, 주문·결제 시스템, 온라인 판매 기술 도입 비용을 일부 지원받을 수 있는 사업 유형입니다.',
    benefit: '스마트 기기·솔루션 도입비 일부 지원 (금액은 공고 확인)',
    docs: ['사업자등록증', '사업장 사진', '도입 계획 견적서'],
    url: 'https://www.sbiz.or.kr/smst', status: ['run'], industries: ['food', 'retail', 'service'], regions: ['전국'], age: 'any',
    purposes: ['digital', 'tech'], smallBiz: true
  },
  {
    id: 'a-sbiz-edu', verified: false, level: 'agency', name: '소상공인 경영·온라인 교육 (역량강화)', org: '소상공인시장진흥공단',
    summary: '경영 기초, 온라인 판매, SNS 마케팅, AI 활용 같은 실전 교육을 무료 또는 저렴하게 받을 수 있는 사업 유형입니다.',
    benefit: '경영·디지털 교육 (무료 또는 저비용, 과정별 확인)',
    docs: ['사업자등록증 (신청 시)'],
    url: 'https://www.sbiz.or.kr', status: ['pre', 'run', 're'], industries: ['전체'], regions: ['전국'], age: 'any',
    purposes: ['training', 'digital', 'marketing'], smallBiz: false
  },
  {
    id: 'a-sbiz-consult', verified: false, level: 'agency', name: '소상공인 경영 컨설팅 (매출 개선)', org: '소상공인시장진흥공단',
    summary: '매출, 비용, 고객, 상권을 전문가와 함께 점검하고 개선안을 받아 보는 컨설팅 유형입니다.',
    benefit: '전문가 경영진단·컨설팅 (자부담 여부는 공고 확인)',
    docs: ['사업자등록증', '최근 매출 자료', '현재 고민 정리 자료'],
    url: 'https://www.sbiz.or.kr', status: ['run', 're'], industries: ['전체'], regions: ['전국'], age: 'any',
    purposes: ['training', 'marketing'], smallBiz: true
  },
  {
    id: 'a-koreg', level: 'agency', name: '신용보증재단 보증 (보증서 발급)', org: '지역신용보증재단',
    summary: '담보가 부족해도 보증서를 받으면 은행에서 대출받기 쉬워지도록 돕는 보증 제도 유형입니다.',
    benefit: '대출 보증 (보증한도·보증료는 재단별 확인)',
    docs: ['사업자등록증', '재무제표 또는 매출 증빙', '대출 신청서'],
    url: 'https://www.koreg.or.kr', status: ['pre', 'run', 're'], industries: ['전체'], regions: ['전국'], age: 'any',
    purposes: ['fund'], smallBiz: true
  },
  {
    id: 'a-tp', verified: false, level: 'agency', name: '테크노파크 기술 개발·사업화 지원', org: '테크노파크 (지역 기술혁신 기관)',
    summary: '제조·기술 기반 창업자가 시제품 제작, 기술 검증, 특허 준비 등을 지원받는 기관 사업 유형입니다.',
    benefit: '시제품 제작, 기술 검증, 장비 활용 지원 (금액은 공고 확인)',
    docs: ['사업자등록증', '기술·제품 설명서', '사업계획서'],
    url: 'https://www.bizinfo.go.kr', status: ['pre', 'run'], industries: ['tech', 'build'], regions: ['전국'], age: 'any',
    purposes: ['tech', 'fund', 'digital'], smallBiz: false
  },
  {
    id: 'a-startup-mentor', verified: false, level: 'agency', name: '창업 교육·멘토링 프로그램', org: '창업진흥원 (K-Startup)',
    summary: '창업 아이디어를 사업 모델로 다듬고, 전문가 멘토에게 조언을 받을 수 있는 교육 프로그램 유형입니다.',
    benefit: '창업 교육, 전문가 멘토링 (모집 일정은 공고 확인)',
    docs: ['신청서', '사업 아이디어 요약 자료'],
    url: 'https://www.k-startup.go.kr', status: ['pre', 're'], industries: ['전체'], regions: ['전국'], age: 'any',
    purposes: ['training', 'restart'], smallBiz: false
  },
  {
    id: 'a-work24', verified: false, level: 'agency', name: '직업훈련·고용 지원 (고용24)', org: '고용노동부 산하 고용센터',
    summary: '직원 채용과 직업훈련을 함께 돕는 고용 지원 제도를 한곳에서 확인하는 유형입니다.',
    benefit: '직업훈련, 채용 지원금 (과정·금액은 고용24 확인)',
    docs: ['사업자등록증', '고용 계획 자료'],
    url: 'https://www.work24.go.kr', status: ['run'], industries: ['전체'], regions: ['전국'], age: 'any',
    purposes: ['hire', 'training'], smallBiz: false
  },
  {
    id: 'a-senior', verified: false, level: 'agency', name: '중장년 창업·재도전 교육 (40세 이상, 유형)', org: '관계 기관 (창업 교육 기관)',
    summary: '40세 이상 중장년이 경험을 살려 새로 사업을 시작하거나 다시 도전할 수 있도록 돕는 교육 유형입니다.',
    benefit: '창업 교육, 컨설팅 (과정·일정은 공고 확인)',
    docs: ['신분증', '경력 증명 자료(선택)'],
    url: 'https://www.k-startup.go.kr', status: ['pre', 'run', 're'], industries: ['전체'], regions: ['전국'], age: 'over40',
    purposes: ['training', 'restart'], smallBiz: false
  }
];

/* ---------- 시·도 대표 사업 (검색으로 확인한 "접수 중" 사업만 수록) ----------
 * 2026년 12월 1일 검색 기준. 모두 접수 마감 2026-12-31로 확인된 사업입니다.
 * 서울·부산은 접수 중 사업을 확인하지 못해 아직 수록하지 않았습니다.
 * 공식 공고 원문에서 자격과 기간을 반드시 다시 확인하세요.
 */
var REGIONAL_PROGRAMS = [
  { id: 'r-dg-fund', level: 'local', name: '구·군 소상공인 경영안정자금 (2026 상반기 공고)', org: '대구 구·군청 (북구·달성군·수성구 등)',
    summary: '구·군에 사업장을 둔 소상공인에게 저리 경영안정자금이나 이자를 지원하는 사업입니다. 구·군마다 조건이 다릅니다.',
    benefit: '저리 경영안정자금, 대출이자 지원 (구·군별 한도 확인)', docs: ['사업자등록증', '매출 증빙 자료', '신분증'],
    url: 'https://www.sbiz24.kr', regions: ['대구광역시'], status: ['run', 're'], industries: ['전체'], age: 'any',
    purposes: ['fund'], smallBiz: true, deadline: '2026-12-31',
    notice: '북구·달성군 등 접수 마감 2026.12.31 (검색 기준). 구·군별 자격이 다르니 해당 구청 공고를 확인하세요.' },
  { id: 'r-dg-guarantee', level: 'local', name: '대구신용보증재단 중소기업·소상공인 이자지원 (2차)', org: '대구신용보증재단',
    summary: '대구에 사업장을 둔 중소기업과 소상공인의 대출 이자 부담을 덜어 주는 사업입니다.',
    benefit: '대출 이자 지원 (한도는 재단 공고 확인)', docs: ['사업자등록증', '대출 신청서', '재무·매출 자료'],
    url: 'https://www.sbiz24.kr', regions: ['대구광역시'], status: ['run', 're'], industries: ['전체'], age: 'any',
    purposes: ['fund'], smallBiz: true, deadline: '2026-12-31', notice: '접수 마감 2026.12.31 (검색 기준).' },

  { id: 'r-ic-guarantee', level: 'local', name: '인천 일자리 창출 특례보증', org: '인천신용보증재단',
    summary: '인천에 사업장을 둔 소상공인이 특례보증을 받아 대출을 쉽게 받을 수 있도록 돕는 사업입니다.',
    benefit: '특례보증 (보증 한도·보증료는 재단 확인)', docs: ['사업자등록증', '고용 현황 자료', '재무 자료'],
    url: 'https://www.incheon.go.kr/eco/ECO050101', regions: ['인천광역시'], status: ['pre', 'run', 're'], industries: ['전체'], age: 'any',
    purposes: ['fund'], smallBiz: true, deadline: '2026-12-31', notice: '접수 마감 2026.12.31 (검색 기준).' },
  { id: 'r-ic-ganghwa', sigungu: '강화', level: 'local', name: '강화군 소상공인 경영안정지원금', org: '인천 강화군청',
    summary: '강화군에 사업장을 두고 사업자등록을 한 소상공인에게 경영안정지원금을 지급하는 사업입니다.',
    benefit: '경영안정지원금 지급 (금액은 공고 확인)', docs: ['사업자등록증', '강화군 사업장 확인 자료'],
    url: 'https://www.incheon.go.kr/eco/ECO050101', regions: ['인천광역시'], status: ['run'], industries: ['전체'], age: 'any',
    purposes: ['fund'], smallBiz: true, deadline: '2026-12-31', notice: '강화군 사업장 대상입니다 (검색 기준, 접수 마감 2026.12.31).' },

  { id: 'r-gj-guarantee', level: 'local', name: '중동사태 대응 소상공인 특례보증', org: '광주신용보증재단',
    summary: '광주 지역 소상공인과 소기업이 경영 위기를 넘길 수 있도록 특례보증을 지원하는 사업입니다.',
    benefit: '특례보증 (한도는 재단 공고 확인)', docs: ['사업자등록증', '매출 증빙 자료', '대출 신청서'],
    url: 'https://www.sbiz24.kr', regions: ['광주광역시'], status: ['run', 're'], industries: ['전체'], age: 'any',
    purposes: ['fund'], smallBiz: true, deadline: '2026-12-31', notice: '접수 마감 2026.12.31 (검색 기준).' },
  { id: 'r-gj-edu', level: 'local', name: '찾아가는 현장교육 (소상공인 교육)', org: '광주 지역 기관 (공고 확인)',
    summary: '광주의 소상공인을 찾아가 현장에서 필요한 교육을 하는 사업입니다.',
    benefit: '현장 교육 (과정·일정은 공고 확인)', docs: ['사업자등록증 또는 사업장 확인 자료'],
    url: 'https://www.sbiz24.kr', regions: ['광주광역시'], status: ['pre', 'run', 're'], industries: ['전체'], age: 'any',
    purposes: ['training'], smallBiz: false, deadline: '2026-12-31', notice: '접수 마감 2026.12.31 (검색 기준).' },

  { id: 'r-dj-guarantee', level: 'local', name: '소상공인 경영위기극복 특례보증', org: '대전광역시청',
    summary: '대전에 사업장을 둔 소상공인 사업자가 경영 위기를 넘길 수 있도록 특례보증을 지원하는 사업입니다.',
    benefit: '특례보증 (한도는 공고 확인)', docs: ['사업자등록증', '매출 증빙 자료', '신분증'],
    url: 'https://www.sbiz24.kr', regions: ['대전광역시'], status: ['run', 're'], industries: ['전체'], age: 'any',
    purposes: ['fund'], smallBiz: true, deadline: '2026-12-31', notice: '접수 마감 2026.12.31 (검색 기준).' },
  { id: 'r-dj-consult', level: 'local', name: '상권분석 경영컨설팅 (하반기)', org: '대전신용보증재단',
    summary: '대전의 소상공인과 예비창업자가 상권을 분석하고 경영 컨설팅을 받을 수 있는 사업입니다.',
    benefit: '상권분석·경영 컨설팅 (자부담 여부는 공고 확인)', docs: ['사업자등록증 또는 사업계획 자료'],
    url: 'https://www.sbiz24.kr', regions: ['대전광역시'], status: ['pre', 'run'], industries: ['전체'], age: 'any',
    purposes: ['training', 'marketing'], smallBiz: false, deadline: '2026-12-31', notice: '접수 마감 2026.12.31 (검색 기준).' },

  { id: 'r-us-fund', level: 'local', name: '울산 소상공인 경영안정자금 (4차)', org: '울산광역시',
    summary: '울산에 사업장을 둔 소상공인의 운영 자금을 저리로 지원하는 사업입니다. 업종에 따라 상시근로자 기준이 있습니다.',
    benefit: '저리 경영안정자금 (한도는 공고 확인)', docs: ['사업자등록증', '매출 증빙 자료', '재무 자료'],
    url: 'https://www.sbiz24.kr', regions: ['울산광역시'], status: ['run', 're'], industries: ['전체'], age: 'any',
    purposes: ['fund'], smallBiz: true, deadline: '2026-12-31', notice: '접수 마감 2026.12.31 (검색 기준). 제조·건설·운송 등은 상시근로자 10명 미만 조건이 있습니다.' },
  { id: 'r-us-online', sigungu: '남구', level: 'local', name: '남구 소상공인 온라인 플랫폼 지원사업', org: '울산 남구청',
    summary: '울산 남구에 사업장을 둔 소상공인의 온라인 판매 채널 입점과 운영을 돕는 사업입니다.',
    benefit: '온라인 플랫폼 입점·운영 지원 (세부 내용은 공고 확인)', docs: ['사업자등록증', '상품 소개 자료'],
    url: 'https://www.sbiz24.kr', regions: ['울산광역시'], status: ['run'], industries: ['전체'], age: 'any',
    purposes: ['marketing', 'digital'], smallBiz: false, deadline: '2026-12-31', notice: '남구 사업장 대상입니다 (검색 기준, 접수 마감 2026.12.31).' },

  { id: 'r-sj-food', level: 'local', name: '식품안심업소 (위생등급제) 컨설팅 추가 모집', org: '세종특별자치시',
    summary: '일반음식점 등 식품 업소가 위생 관리 수준을 높이도록 컨설팅을 지원하는 사업입니다.',
    benefit: '위생 컨설팅 (세부 내용은 공고 확인)', docs: ['영업신고증', '사업자등록증'],
    url: 'https://www.sbiz24.kr', regions: ['세종특별자치시'], status: ['run'], industries: ['food'], age: 'any',
    purposes: ['training'], smallBiz: false, deadline: '2026-12-31', notice: '접수 마감 2026.12.31 (검색 기준). 일반음식점 등 식품 업소 대상입니다.' },

  { id: 'r-gg-closure', level: 'local', name: '소상공인 사업정리 지원사업', org: '경기도시장상권진흥원',
    summary: '경기도 내 폐업한 소상공인과 폐업 예정 소상공인이 사업을 깔끔하게 정리하고 재도전을 준비하도록 돕는 사업입니다.',
    benefit: '사업정리 비용 지원, 재기 컨설팅 (금액은 공고 확인)', docs: ['사업자등록증', '폐업 사실 증명 또는 폐업 예정 증명'],
    url: 'https://www.sbiz24.kr', regions: ['경기도'], status: ['re', 'run'], industries: ['전체'], age: 'any',
    purposes: ['restart'], smallBiz: false, deadline: '2026-12-31', notice: '접수 마감 2026.12.31 (검색 기준).' },

  { id: 'r-gw-recover', level: 'local', name: '새출발기금 협업 재기 지원사업', org: '강원특별자치도경제진흥원',
    summary: '새출발기금 채무조정 약정을 맺은 강원 소상공인과 자영업자의 재기를 돕는 사업입니다.',
    benefit: '재기 지원 (세부 내용은 공고 확인)', docs: ['새출발기금 약정 확인 서류', '사업자등록증'],
    url: 'https://www.sbiz24.kr', regions: ['강원특별자치도'], status: ['re', 'run'], industries: ['전체'], age: 'any',
    purposes: ['restart', 'fund'], smallBiz: false, deadline: '2026-12-31', notice: '접수 마감 2026.12.31 (검색 기준).' },
  { id: 'r-gw-fund', level: 'local', name: '2026년 1차 소상공인 경영안정자금', org: '강원신용보증재단',
    summary: '강원도 내에 사업장을 둔 개인사업자 소상공인에게 경영안정자금을 지원하는 사업입니다.',
    benefit: '경영안정자금 (한도는 재단 공고 확인)', docs: ['사업자등록증', '매출 증빙 자료', '신분증'],
    url: 'https://www.sbiz24.kr', regions: ['강원특별자치도'], status: ['run', 're'], industries: ['전체'], age: 'any',
    purposes: ['fund'], smallBiz: true, deadline: '2026-12-31', notice: '접수 마감 2026.12.31 (검색 기준).' },

  { id: 'r-cb-ip', level: 'local', name: '소상공인 IP출원(상표출원) 지원사업', org: '충청북도기업진흥원',
    summary: '충북 소상공인이 자기 브랜드를 상표로 등록할 수 있도록 출원 비용을 지원하는 사업입니다.',
    benefit: '상표출원 비용 지원 (세부 내용은 공고 확인)', docs: ['사업자등록증', '상표 도안 자료'],
    url: 'https://www.sbiz24.kr', regions: ['충청북도'], status: ['pre', 'run'], industries: ['전체'], age: 'any',
    purposes: ['marketing'], smallBiz: false, deadline: '2026-12-31', notice: '접수 마감 2026.12.31 (검색 기준).' },

  { id: 'r-cn-franchise', level: 'local', name: '프랜차이즈 가맹 소상공인 법률 지원사업', org: '충남경제진흥원',
    summary: '충남의 프랜차이즈 가맹 소상공인이 가맹 분쟁에 대해 전문가 상담과 법률 컨설팅을 받을 수 있는 사업입니다.',
    benefit: '법률 상담, 심층 컨설팅 (세부 내용은 공고 확인)', docs: ['가맹계약서', '사업자등록증'],
    url: 'https://www.sbiz24.kr', regions: ['충청남도'], status: ['run'], industries: ['전체'], age: 'any',
    purposes: ['training'], smallBiz: false, deadline: '2026-12-31', notice: '접수 마감 2026.12.31 (검색 기준).' },
  { id: 'r-cn-ip', level: 'local', name: '소상공인 IP출원(상표) 지원사업', org: '충남북부상공회의소',
    summary: '충남 소상공인의 상표출원을 돕는 사업입니다. 사업자등록증을 가진 소상공인이 대상입니다.',
    benefit: '상표출원 지원 (세부 내용은 공고 확인)', docs: ['사업자등록증', '상표 도안 자료'],
    url: 'https://www.sbiz24.kr', regions: ['충청남도'], status: ['pre', 'run'], industries: ['전체'], age: 'any',
    purposes: ['marketing'], smallBiz: false, deadline: '2026-12-31', notice: '접수 마감 2026.12.31 (검색 기준).' },

  { id: 'r-jb-guarantee', sigungu: '남원', level: 'local', name: '남원시 소상공인 희망더드림 특례보증 (재공고)', org: '남원시청',
    summary: '남원시에서 사업장을 운영하는 소상공인이 특례보증을 받을 수 있도록 돕는 사업입니다.',
    benefit: '특례보증 (한도는 공고 확인)', docs: ['사업자등록증', '매출 증빙 자료'],
    url: 'https://www.sbiz24.kr', regions: ['전북특별자치도'], status: ['run', 're'], industries: ['전체'], age: 'any',
    purposes: ['fund'], smallBiz: true, deadline: '2026-12-31', notice: '남원시 사업장 대상입니다 (검색 기준, 접수 마감 2026.12.31).' },

  { id: 'r-jn-fund', level: 'local', name: '소상공인 육성자금 지원 (창업 2년 미만)', org: '전남신용보증재단',
    summary: '전남에서 창업한 지 2년 미만인 소상공인에게 육성자금을 지원하는 사업입니다.',
    benefit: '육성자금 지원 (한도는 재단 공고 확인)', docs: ['사업자등록증', '사업계획서'],
    url: 'https://www.sbiz24.kr', regions: ['전라남도'], status: ['pre', 'run'], industries: ['전체'], age: 'any',
    maxYears: 2, purposes: ['fund'], smallBiz: true, deadline: '2026-12-31', notice: '접수 마감 2026.12.31 (검색 기준).' },
  { id: 'r-jn-ip', level: 'local', name: '소상공인 상표출원(IP) 지원사업', org: '전남테크노파크',
    summary: '전남 소상공인의 상표출원을 돕는 사업입니다. 전남 소재 사업자등록증 보유자가 대상입니다.',
    benefit: '상표출원 지원 (세부 내용은 공고 확인)', docs: ['사업자등록증', '상표 도안 자료'],
    url: 'https://www.sbiz24.kr', regions: ['전라남도'], status: ['pre', 'run'], industries: ['전체'], age: 'any',
    purposes: ['marketing'], smallBiz: false, deadline: '2026-12-31', notice: '접수 마감 2026.12.31 (검색 기준).' },

  { id: 'r-gb-card', sigungu: '청송', level: 'local', name: '청송군 소상공인 카드수수료 지원 (참여 점포)', org: '청송군청',
    summary: '청송군에 사업장을 둔 소상공인의 카드 수수료 부담을 덜어 주는 사업입니다.',
    benefit: '카드수수료 지원 (지원 방식은 공고 확인)', docs: ['사업자등록증', '2025년 매출 증빙 자료'],
    url: 'https://www.sbiz24.kr', regions: ['경상북도'], status: ['run'], industries: ['전체'], age: 'any',
    purposes: ['fund'], smallBiz: true, deadline: '2026-12-31', notice: '청송군 소재, 2025년 연매출 3억 원 이하 조건입니다 (검색 기준, 접수 마감 2026.12.31).' },

  { id: 'r-gn-online', level: 'local', name: '소상공인 온라인 입점 지원사업', org: '경상남도투자경제진흥원',
    summary: '경남에 사업장을 둔 소상공인이나 여성기업이 온라인 쇼핑몰에 입점하도록 돕는 사업입니다.',
    benefit: '온라인 입점 지원 (세부 내용은 공고 확인)', docs: ['사업자등록증', '상품 소개 자료'],
    url: 'https://www.sbiz24.kr', regions: ['경상남도'], status: ['pre', 'run', 're'], industries: ['전체'], age: 'any',
    purposes: ['marketing', 'digital'], smallBiz: false, deadline: '2026-12-31', notice: '접수 마감 2026.12.31 (검색 기준).' },

  { id: 'r-jj-recover', level: 'local', name: '폐업위기 소상공인 회복지원사업', org: '제주경제통상진흥원',
    summary: '제주의 폐업 위기 소상공인이 경영을 회복할 수 있도록 지원하는 사업입니다.',
    benefit: '경영 회복 지원 (세부 내용은 공고 확인)', docs: ['사업자등록증', '매출 감소 증빙 자료'],
    url: 'https://www.sbiz24.kr', regions: ['제주특별자치도'], status: ['run', 're'], industries: ['전체'], age: 'any',
    purposes: ['restart', 'fund'], smallBiz: false, deadline: '2026-12-31', notice: '접수 마감 2026.12.31 (검색 기준).' },
  { id: 'r-jj-reentry', level: 'local', name: '소상공인·자영업자 재기지원사업', org: '제주신용보증재단',
    summary: '제주의 폐업 예정이나 영업 중인 소상공인과 자영업자의 재기를 돕는 사업입니다.',
    benefit: '재기 지원, 보증 연계 (세부 내용은 공고 확인)', docs: ['사업자등록증 또는 폐업 예정 증명', '대출 현황 자료'],
    url: 'https://www.sbiz24.kr', regions: ['제주특별자치도'], status: ['run', 're'], industries: ['전체'], age: 'any',
    purposes: ['restart', 'fund'], smallBiz: false, deadline: '2026-12-31', notice: '접수 마감 2026.12.31 (검색 기준).' },
  { id: 'r-jj-digital', verified: false, level: 'local', name: '소상공인 디지털전환 마케팅교육 (9기)', org: '제주 지역 기관 (공고 확인)',
    summary: '제주 소상공인이 온라인 마케팅과 디지털 도구를 익히도록 돕는 교육 사업입니다.',
    benefit: '디지털 마케팅 교육 (과정·일정은 공고 확인)', docs: ['사업자등록증'],
    url: 'https://www.sbiz24.kr', regions: ['제주특별자치도'], status: ['pre', 'run', 're'], industries: ['전체'], age: 'any',
    purposes: ['digital', 'training'], smallBiz: false, deadline: '2026-12-31', notice: '접수 마감 2026.12.31 (검색 기준).' },
  { id: 'r-jj-academy', verified: false, level: 'local', name: '소상공인 경영아카데미 5·7 경영교육 (2기)', org: '제주 지역 기관 (공고 확인)',
    summary: '제주 소상공인이 경영 기초부터 실무까지 배울 수 있는 교육 과정입니다.',
    benefit: '경영 교육 (과정·일정은 공고 확인)', docs: ['사업자등록증 또는 창업 예정 자료'],
    url: 'https://www.sbiz24.kr', regions: ['제주특별자치도'], status: ['pre', 'run'], industries: ['전체'], age: 'any',
    purposes: ['training'], smallBiz: false, deadline: '2026-12-31', notice: '접수 마감 2026.12.31 (검색 기준).' },
  { id: 'r-seoul-track2', level: 'local', name: '위기 소상공인 조기발굴 및 선제지원 (Track2)', org: '서울신용보증재단',
    summary: '서울에서 점포를 운영하는 소상공인 중 경영 위기 신호가 보이는 곳을 미리 찾아 선제적으로 지원하는 사업입니다.',
    benefit: '경영 상담, 금융 지원 연계 (세부 내용은 공고 확인)', docs: ['사업자등록증', '매출 감소 증빙 자료', '신분증'],
    url: 'https://news.seoul.go.kr/economy', regions: ['서울특별시'], status: ['run', 're'], industries: ['전체'], age: 'any',
    purposes: ['fund', 'restart'], smallBiz: true, deadline: '2026-12-31',
    notice: '2026년 하반기 모집, 접수 마감 2026.12.31 (검색 기준). 서울 점포 운영 소상공인 대상입니다.' },
  { id: 'r-busan-lowrate', level: 'local', name: '1%대 저리 대출·대환 대출 (민생100일 비상조치)', org: '부산광역시 · 부산신용보증재단',
    summary: '부산 소상공인이 고금리 대출을 저리로 바꿔 이자 부담을 줄일 수 있도록 돕는 자금 사업입니다.',
    benefit: '저리 대출·대환, 최대 3천만 원 (자금 소진 시 마감, 조건은 공고 확인)', docs: ['사업자등록증', '기존 대출 내역서', '신분증'],
    url: 'https://www.busan.go.kr/biz/community07', regions: ['부산광역시'], status: ['run', 're'], industries: ['전체'], age: 'any',
    purposes: ['fund'], smallBiz: true, deadline: '2026-12-31',
    notice: '지원기간 2026.9.17.~12.31. 자금이 먼저 소진되면 조기 마감됩니다 (검색 기준).' },
  { id: 'r-busan-total', level: 'local', name: '소상공인 경영개선 토탈패키지 지원 (2차)', org: '부산신용보증재단',
    summary: '부산 소상공인의 경영 상태를 진단하고 개선 과정을 함께 지원하는 패키지 사업입니다.',
    benefit: '경영개선 지원, 최대 400만 원 (세부 내용은 공고 확인)', docs: ['사업자등록증', '매출 자료', '경영 개선 계획서'],
    url: 'https://www.busansinbo.or.kr/portal/board/post/view.do?bcIdx=565&idx=8019&mid=0301010000', regions: ['부산광역시'], status: ['run'], industries: ['전체'], age: 'any',
    purposes: ['training', 'marketing'], smallBiz: true, deadline: '2026-06-30',
    notice: '사전진단은 2026.6.17. 17:00까지이며, 적격자의 신청서 접수는 2026.6.30. 17:00에 마감되었습니다.' },
  { id: 'r-busan-funds', level: 'local', name: '중소기업·소상공인 자금지원계획 (10차 변경)', org: '부산경제진흥원',
    summary: '부산의 중소기업과 소상공인에게 운영 자금을 지원하는 자금 계획입니다.',
    benefit: '운영 자금 지원 (한도·금리는 공고 확인)', docs: ['사업자등록증', '재무 자료'],
    url: 'https://www.busan.go.kr/biz/community07', regions: ['부산광역시'], status: ['run'], industries: ['전체'], age: 'any',
    purposes: ['fund'], smallBiz: true, deadline: '2026-12-31',
    notice: '접수 마감 2026.12.31 (검색 기준). 자금 소진 시 조기 마감될 수 있습니다.' },
  { id: 'r-cn-cheonan', level: 'local', sigungu: '천안', name: '천안시 소상공인 특례보증 지원사업', org: '충남신용보증재단',
    summary: '천안시에서 사업장을 운영하는 소상공인이 특례보증으로 대출을 받을 수 있도록 돕는 사업입니다.',
    benefit: '특례보증, 업체당 최대 5천만 원 (조건은 공고 확인)', docs: ['사업자등록증', '매출 증빙 자료', '신분증'],
    url: 'https://www.sbiz24.kr', regions: ['충청남도'], status: ['pre', 'run', 're'], industries: ['전체'], age: 'any',
    purposes: ['fund'], smallBiz: true, deadline: '2026-12-31', notice: '천안시 사업장 대상입니다. 접수 마감 2026.12.31 (검색 기준).' },
  { id: 'r-gg-ansan', level: 'local', sigungu: '안산', name: '안산시 소상공인 특례보증 추가 지원', org: '경기신용보증재단 안산지점',
    summary: '안산시 관내 소상공인이 특례보증을 추가로 받을 수 있도록 지원하는 사업입니다.',
    benefit: '특례보증, 업체당 최대 5천만 원 (대출 심사는 별도)', docs: ['사업자등록증', '매출 증빙 자료', '신분증'],
    url: 'https://www.ansan.go.kr/www/main/main.do', regions: ['경기도'], status: ['run', 're'], industries: ['전체'], age: 'any',
    purposes: ['fund'], smallBiz: true, deadline: '2026-12-31',
    notice: '안산시 관내 소상공인 대상입니다. 집계 사이트는 접수 마감을 2026.12.31로 적었지만, 예산이 먼저 소진되면 조기 마감될 수 있습니다.' },
  { id: 'r-gn-kimhae', level: 'local', sigungu: '김해', name: '김해온몰 입점기업 모집', org: '김해의생명산업진흥원',
    summary: '김해시에 소재한 통신판매 사업자가 온라인 쇼핑몰에 입점해 판로를 넓힐 수 있도록 돕는 사업입니다.',
    benefit: '온라인 쇼핑몰 입점 지원 (세부 내용은 공고 확인)', docs: ['사업자등록증', '통신판매업 신고증', '상품 소개 자료'],
    url: 'https://www.gimhae.go.kr/main.web', regions: ['경상남도'], status: ['run', 're'], industries: ['전체'], age: 'any',
    purposes: ['marketing', 'digital'], smallBiz: false, deadline: '2026-12-31',
    notice: '김해시 소재 통신판매 사업자 대상입니다 (검색 기준, 접수 마감 2026.12.31).' },
  { id: 'r-gg-insurance', level: 'local', name: '1인 소상공인 고용보험료 지원 (2차 모집)', org: '경기도시장상권진흥원',
    summary: '경기도 내에서 혼자 사업하는 1인 소상공인의 고용보험료 일부를 지원하는 사업입니다.',
    benefit: '고용보험료 일부 지원 (금액은 공고 확인)', docs: ['사업자등록증', '고용보험 가입 확인 자료'],
    url: 'https://www.sbiz24.kr', regions: ['경기도'], status: ['run'], industries: ['전체'], age: 'any',
    purposes: ['fund'], smallBiz: false, deadline: '2026-12-31',
    notice: '2차 신청은 2026.12.31 오후 6시까지입니다 (보도 기준).' }
];

/* 지자체 사업은 위 REGIONAL_PROGRAMS로 대체했습니다. */
var LOCAL_TEMPLATES = [];

var PROGRAMS = CENTRAL_PROGRAMS.concat(AGENCY_PROGRAMS, REGIONAL_PROGRAMS);
