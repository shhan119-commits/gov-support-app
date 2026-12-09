/* 공고 추천은 신청 자격의 확정 판정이 아닙니다. 확인 가능한 불일치만 제외합니다. */
var MatchEngine = (function () {
  'use strict';
  var DAY = 86400000;
  var aliases = {
    서울: ['서울특별시','서울시','서울'], 부산: ['부산광역시','부산시','부산'],
    대구: ['대구광역시','대구시','대구'], 인천: ['인천광역시','인천시','인천'],
    광주: ['광주광역시','광주'], 대전: ['대전광역시','대전시','대전'],
    울산: ['울산광역시','울산시','울산'], 세종: ['세종특별자치시','세종시','세종'],
    경기: ['경기도','경기'], 강원: ['강원특별자치도','강원도','강원'],
    충북: ['충청북도','충북'], 충남: ['충청남도','충남'],
    전북: ['전북특별자치도','전라북도','전북'], 전남: ['전라남도','전남'],
    경북: ['경상북도','경북'], 경남: ['경상남도','경남'], 제주: ['제주특별자치도','제주도','제주']
  };
  var labels = {
    status: { pre:'예비창업', run:'운영 중', re:'재창업 준비' },
    industry: { food:'음식·카페', retail:'소매·온라인 쇼핑', service:'서비스', tech:'제조·기술', build:'건설·운송·생산', other:'기타' },
    purpose: { fund:'정책자금·보증', training:'교육·컨설팅', marketing:'마케팅·판로', digital:'디지털 전환', export:'수출', tech:'기술개발', hire:'채용·고용', restart:'재기·채무 정리' },
    trait: { female:'여성 대표', disabled:'장애인', multicultural:'다문화 가정', lowincome:'저소득·취약계층', social:'사회적 가치 실천', closed:'폐업 경험' }
  };
  var ranges = {
    years: { none:[0,0], under1:[0,1], '1-3':[1,3], '3-7':[3,7], '7+':[7,Infinity] },
    age: { youth:[0,39], middle:[40,59], senior:[60,Infinity] }
  };
  function today(now) { return new Date(now == null ? Date.now() : now).toLocaleDateString('sv-SE', { timeZone:'Asia/Seoul' }); }
  function validDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    var d = new Date(value + 'T00:00:00Z');
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === value;
  }
  function recent(iso, now, limit) {
    var age = now - Date.parse(iso);
    return Number.isFinite(age) && age >= -60000 && age <= limit;
  }
  function regions(value) {
    var s = String(value || '').normalize('NFKC');
    return Object.keys(aliases).filter(function (key) {
      return aliases[key].some(function (name) {
        // 광주시(경기도)는 광주광역시로 처리하지 않습니다.
        return new RegExp('(^|[^가-힣])' + name + '(?=$|[^가-힣])').test(s);
      });
    });
  }
  function region(value) { return regions(value)[0] || ''; }
  function district(value) { return String(value || '').normalize('NFKC').replace(/\s/g,'').replace(/(특별자치시|광역시|특별시)/g,'').replace(/[시군구]$/,''); }
  function titleKey(value) { return String(value || '').normalize('NFKC').toLowerCase().replace(/&amp;/g,'&').replace(/[\s\p{P}\p{S}]/gu,''); }
  function noticeId(value) {
    try {
      var u = new URL(value);
      if (u.protocol !== 'https:' || u.username || u.password || u.port) return '';
      var h = u.hostname.replace(/^www\./,'');
      if (h === 'bizinfo.go.kr' && ['/sii/siia/selectSIIA200Detail.do','/web/lay1/bbs/S1T122C128/AS/74/view.do'].includes(u.pathname) &&
          u.searchParams.getAll('pblancId').length === 1 && /^PBLN_\d+$/.test(u.searchParams.get('pblancId') || '')) return 'bizinfo:' + u.searchParams.get('pblancId');
      if (h === 'k-startup.go.kr' && /^\/web\/contents\/bizpbanc-(ongoing|deadline)\.do$/.test(u.pathname) &&
          u.searchParams.getAll('pbancSn').length === 1 && /^\d+$/.test(u.searchParams.get('pbancSn') || '')) return 'kstartup:' + u.searchParams.get('pbancSn');
      if (h === 'sbiz24.kr' && u.pathname === '/' && /^#\/(?:pbanc|lcgPbanc)\/\d+$/.test(u.hash)) return 'sbiz24:' + u.hash.split('/').pop();
    } catch (e) { /* 미확인 주소 제외 */ }
    return '';
  }
  function isOpen(item, now) {
    var day = today(now);
    if (!item || !validDate(item.start) || !validDate(item.end) || item.start > item.end || item.start > day || item.end < day) return false;
    if (item.closed === true || /^(마감|종료|접수마감|신청불가|N)$/.test(item.status || '')) return false;
    if (item.endAt) {
      if (!/T.*(?:Z|[+-]\d{2}:\d{2})$/.test(item.endAt) || !Number.isFinite(Date.parse(item.endAt)) || Date.parse(item.endAt) <= now) return false;
    }
    return Boolean(noticeId(item.url));
  }
  function eligibility(item, a) {
    var reasons = [], checks = [];
    var meta = String(item.region || '');
    // 지역 태그가 누락된 공급원은 공고명 선두의 [지역]을 보조 근거로 사용합니다.
    var prefix = (String(item.title || '').match(/^\s*\[([^\]]+)\]/) || [,''])[1];
    var explicit = regions(meta), fromTitle = regions(prefix);
    var wanted = region(a.region), national = /전국/.test(meta);
    var listed = explicit.length ? explicit : fromTitle;
    // 전국 태그가 붙어도 [경기도 ... 지원]처럼 지역 한정이 명시된 제목은 우선합니다.
    if (fromTitle.length && /지원/.test(prefix)) { listed = fromTitle; national = false; }
    if (!national && wanted && listed.length && !listed.includes(wanted)) return null;
    if (!wanted) checks.push('사업장 시·도 확인 필요');
    else if (listed.includes(wanted)) reasons.push('사업장 시·도 일치');
    else if (national) reasons.push('전국 대상');
    else checks.push('공고의 대상 지역 확인 필요');
    // 제목이나 대상의 명시적인 시·군·구 한정 조건만 비교합니다.
    var target = String(item.target || '');
    var areaText = meta + ' ' + prefix;
    var restricted = target.match(/([가-힣]{2,8}[시군구])\s*(?:관내|소재|내에?\s*(?:소재|사업장))/g) || [];
    areaText += ' ' + restricted.join(' ');
    var districts = (areaText.match(/[가-힣]{2,8}[시군구](?=\s|,|·|$|관내|소재)/g) || []).filter(function (v) { return !regions(v).length && !/광역시|특별시|특별자치시/.test(v); });
    if (districts.length && a.sigungu && !/전입|이전\s*예정|이전\s*가능/.test(target) && !districts.some(function (v) { return district(v) === district(a.sigungu); })) return null;
    if (districts.length && !a.sigungu) checks.push('대상 시·군·구 확인 필요');
    if (districts.length && a.sigungu) reasons.push('사업장 시·군·구 일치');

    if (/^(?:위탁기관|수행기관|주관기관|전문기관|운영기관)$/.test(target.trim())) return null;
    var positive = target.split(/(?:※|□ 우대|우대 대상|제외 대상|신청 불가|신청불가)/)[0];
    var preExcluded = /예비창업자[^.。\n]*(?:신청\s*불가|제외)/.test(target) && !/예비창업자[^.。\n]*(?:제외|불가)[^.。\n]*지원/.test(target);
    var acceptsPre = /예비|일반인|누구나/.test(positive) && !preExcluded;
    var acceptsRun = /기창업|창업기업|중소기업|소상공인|사업자|기업|상인/.test(positive.replace(/예비창업자/g,''));
    var preOnly = /예비창업자\s*(?:만|전용|대상|한정)/.test(positive) || /^예비창업자$/.test(positive.trim());
    if (a.status === 'run' && preOnly && !/기창업|창업기업|사업자/.test(positive.replace(/예비창업자/g,''))) return null;
    if (a.status !== 'run' && (preExcluded || (acceptsRun && !acceptsPre && !/폐업|재창업|재도전/.test(positive)))) return null;
    if (!target) checks.push('신청 대상 정보 미제공');
    else checks.push('사업 상태와 세부 신청·제외 조건은 원문 확인');
    if (/재창업자\s*(?:만|전용|대상)|폐업\s*경험[자이].*대상/.test(positive) && !(a.traits || []).includes('closed') && a.status !== 're') return null;
    for (var pair of [['female',/여성(?:기업|대표|창업자)\s*(?:만|대상|전용|한정)/],['disabled',/장애인(?:기업|창업자)?\s*(?:만|대상|전용|한정)/]]) {
      if (pair[1].test(positive) && !(a.traits || []).includes(pair[0])) return null;
    }
    // 구간을 중간값 하나로 바꾸지 않습니다. 일부만 겹치면 경계 확인을 안내합니다.
    var yearText = String(item.years || '');
    var yearRange = ranges.years[a.years];
    var maxYear = positive.match(/(?:창업|업력|창업일로부터|설립)[^\d]{0,12}(\d+)\s*년\s*(이내|미만|이하)/);
    if (!maxYear && yearText && !/이상/.test(yearText)) {
      var maxima = [...yearText.matchAll(/(\d+)\s*년\s*(미만|이내|이하)/g)];
      if (maxima.length) maxYear = ['',String(Math.max.apply(null,maxima.map(function (m) { return Number(m[1]); }))), '미만'];
    }
    if (yearText && a.status !== 'run' && !/예비|재창업/.test(yearText)) return null;
    if (maxYear && a.status === 'run' && yearRange) {
      var cap = Number(maxYear[1]);
      if (yearRange[0] > cap || (yearRange[0] === cap && maxYear[2] === '미만')) return null;
      if (yearRange[1] > cap || yearRange[0] === cap || !Number.isFinite(yearRange[1])) checks.push('업력 경계: ' + cap + '년 ' + maxYear[2] + ' 여부 확인');
      else reasons.push('업력 구간 부합');
    }
    var minYear = positive.match(/(?:창업|업력|설립)[^\d]{0,12}(\d+)\s*년\s*(이상|초과)/);
    if (minYear && yearRange && yearRange[1] <= Number(minYear[1])) return null;
    if (minYear) checks.push('최소 업력 조건 원문 확인');
    var ageRange = /(?:청년.{0,12})?(?:및|또는)\s*중장년|연령\s*제한\s*없/.test(positive) ? null : ranges.age[a.age], ageMax = positive.match(/(?:만\s*)?(\d{2})\s*세\s*(이하|미만)/), ageMin = positive.match(/(?:만\s*)?(\d{2})\s*세\s*(이상|초과)/);
    var ageBand = positive.match(/(?:만\s*)?(\d{2})\s*(?:세\s*)?[~～∼-]\s*(\d{2})\s*세/);
    if (ageRange && ageBand && (ageRange[0] > +ageBand[2] || ageRange[1] < +ageBand[1])) return null;
    if (ageRange && ageMax && (ageRange[0] > +ageMax[1] || (ageRange[0] === +ageMax[1] && ageMax[2] === '미만'))) return null;
    if (ageRange && ageMin && (ageRange[1] < +ageMin[1] || (ageRange[1] === +ageMin[1] && ageMin[2] === '초과'))) return null;
    if (ageBand || ageMax || ageMin || /청년/.test(item.title + ' ' + positive)) checks.push('대표자 연령·기준일 확인 필요');
    var industries = { food:/음식점|음식업|외식업/, retail:/도소매업|소매업/, service:/서비스업/, tech:/제조업|제조기업/, build:/건설업|운송업/ };
    var industryOnly = positive.match(/(제조업|제조기업|음식점|음식업|외식업|도소매업|소매업|서비스업|건설업|운송업)\s*(?:만|전용|한정)/);
    if (industryOnly && a.industry !== 'other' && !industries[a.industry]?.test(industryOnly[1])) return null;
    var revenueRange = { none:[0,0], under1:[0,10000], '1-5':[10000,50000], over5:[50000,Infinity] }[a.revenue];
    var revenueCap = positive.match(/(?:연\s*매출|매출액)\s*(?:이|은|이\s*|기준\s*)?(\d+(?:\.\d+)?)\s*(억\s*원|만\s*원)\s*(이하|미만)/);
    if (revenueCap && revenueRange) {
      var capRevenue = +revenueCap[1] * (/억/.test(revenueCap[2]) ? 10000 : 1);
      if (revenueRange[0] > capRevenue || (revenueRange[0] === capRevenue && revenueCap[3] === '미만')) return null;
      if (revenueRange[1] > capRevenue || revenueRange[0] === capRevenue) checks.push('매출 구간 일부가 공고 기준을 넘을 수 있어요');
      else reasons.push('매출 구간 부합');
    }
    var employeeRange = { '0':[0,0], '1-4':[1,4], '5-9':[5,9], '10+':[10,Infinity] }[a.employees];
    var employeeCap = positive.match(/(?:상시\s*)?(?:근로자|직원)\s*(?:수)?\s*(\d+)\s*(?:명|인)\s*(미만|이하)/);
    if (employeeCap && employeeRange) {
      if (employeeRange[0] > +employeeCap[1] || (employeeRange[0] === +employeeCap[1] && employeeCap[2] === '미만')) return null;
      checks.push('상시 근로자 산정 기준·기준일 확인 필요');
    }
    if (a.status === 'run' && a.years === 'none') checks.push('입력한 사업 상태와 업력을 다시 확인해 주세요');
    checks.push('업종·매출·근로자 수·증빙서류 및 조기 마감 여부 원문 확인');
    return { reasons:reasons, checks:[...new Set(checks)] };
  }
  // 구형 유형 예시는 현재 공고로 사용하지 않습니다.
  function run() { return []; }
  return { labels:labels, region:region, regions:regions, district:district, today:today, validDate:validDate,
    recent:recent, noticeId:noticeId, titleKey:titleKey, isOpen:isOpen, eligibility:eligibility, run:run, DAY:DAY };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = MatchEngine;
