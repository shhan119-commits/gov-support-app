/* 공개 공고만 요청하며 설문 답변은 기기 안에서 비교합니다. */
var OfficialAnnouncements = (function () {
  'use strict';
  var base = 'https://raw.githubusercontent.com/shhan119-commits/gov-support-app/main/data/';
  var sources = { sbiz24:'소상공인24', bizinfo:'기업마당', kstartup:'K-Startup' };
  var terms = {
    fund:/정책자금|경영안정자금|시설자금|운전자금|금융지원|융자|대출|신용보증|특례보증|보증료/,
    training:/교육(?!부|청|기관|장비|환경|시스템)|컨설팅|멘토링|실무\s*연수|특강|아카데미/,
    marketing:/판로|마케팅|홍보\s*지원|온라인\s*(?:판매|입점)|쇼핑몰\s*(?:판매|입점)|내수/,
    digital:/디지털\s*(?:전환|교육|역량|컨설팅)|AI\s*(?:활용|교육|도입)|인공지능\s*(?:활용|교육|도입)|스마트\s*(?:상점|공장)|키오스크|업무\s*자동화|온라인\s*쇼핑몰\s*(?:통합\s*)?관리\s*시스템/i,
    export:/수출|해외\s*(?:진출|판로|시장|전시|박람회|인증|규격|물류|유통|판매|입점|마케팅|바이어|수요처|지사화|현지화|창업)|바이어\s*(?:발굴|매칭|상담)|한국관\s*(?:참가|운영|구성)|글로벌\s*(?:진출|판로|시장|마케팅|교류|사업화|액셀러레이팅|투자\s*유치)|글로벌[^.。]{0,24}(?:전시회|박람회)|크로스보더\s*(?:이커머스|전자상거래)/,
    tech:/기술\s*(?:개발|지원|사업화)|연구\s*개발|시제품|제품\s*실증|R\s*&\s*D/i,
    hire:/채용\s*(?:지원|장려)|고용\s*(?:지원|장려|유지)|인건비\s*지원|일자리\s*창출/,
    restart:/희망리턴패키지|재도전|재창업|재기|채무\s*(?:조정|정리)|폐업\s*(?:지원|정리)/
  };

  function isExportNotice(item,category) {
    var classification = category.split(/[|,/;·ㆍ]/).map(function (label) { return label.trim(); });
    if (classification.includes('글로벌') || terms.export.test(category + ' ' + item.title) ||
        /\b(?:export(?:ing)?|global\s+(?:gateway|market\s+entry|expansion|accelerat\w*)|overseas\s+(?:market|expansion|sales))\b/i.test(item.title)) return true;
    // Some sources omit the export category. Require a concrete program or applicant condition in the body.
    var scope = [item.summary,item.target].filter(Boolean).join(' ');
    return /수출\s*(?:바우처|컨소시엄|상담회|보험료|물류비|지원사업|기업\s*(?:대상|전용))|(?:해외\s*(?:진출|시장\s*개척|판로\s*개척|전시회\s*참가|인증\s*획득|온라인\s*판매)|글로벌\s*(?:시장\s*진출|판로\s*개척))\s*(?:을|를|에|이)?\s*(?:지원|희망|희망하는|희망하는 기업|계획|준비)|해외\s*바이어\s*(?:매칭|상담)\s*지원/.test(scope);
  }

  var categoryPurpose = new Map([
    ['금융','fund'], ['교육','training'], ['창업교육','training'], ['내수','marketing'],
    ['디지털','digital'], ['디지털전환','digital'], ['인력','hire'], ['고용','hire'],
    ['기술','tech'], ['기술개발','tech'], ['재기','restart'], ['재창업','restart']
  ]);
  var explicitSupport = {
    fund: /(?:정책자금|경영안정자금|운전자금|시설자금|융자|대출|신용보증|특례보증|보증료)\s*(?:을|를)?\s*(?:지원|제공|추천|공급|실행)/,
    training: /(?:교육|컨설팅|멘토링|특강)\s*(?:프로그램|과정|수강료|비용|서비스)?\s*(?:을|를)?\s*(?:지원|제공|운영)|교육생\s*(?:을\s*)?모집/,
    marketing: /(?:마케팅|홍보|판로\s*개척|온라인\s*(?:판매|입점))\s*(?:비용|사업|프로그램)?\s*(?:을|를)?\s*(?:지원|제공)/,
    digital: /(?:디지털\s*전환|AI\s*도입|인공지능\s*도입|키오스크\s*도입|업무\s*자동화)\s*(?:을|를)?\s*(?:지원|제공)/i,
    tech: /(?:기술\s*개발|연구\s*개발|시제품\s*(?:제작|개발)|제품\s*실증)\s*(?:비용|사업비)?\s*(?:을|를)?\s*(?:지원|제공)/,
    hire: /(?:신규\s*채용|고용\s*유지|인건비|채용장려금|고용장려금)\s*(?:을|를)?\s*(?:지원|제공|지급)/,
    restart: /(?:재창업|재기|채무\s*조정|폐업\s*정리|점포\s*철거)\s*(?:비용|사업비)?\s*(?:을|를)?\s*(?:지원|제공)/
  };

  function purposeMatches(item,selected) {
    var title = item.title;
    var category = String(item.category || '').replace(/소상공인24 미접수 사업 공고게시 전용/g,'');
    // These announcements recruit providers, staff or audiences for an event.
    if (/(?:수행기관|운영기관|위탁기관|전문기관|공급기업|강사|평가위원|심사위원|위원단)\s*(?:(?:공개|추가|신규|선정)\s*)?(?:선정|모집)|(?:성과|사례)\s*공유회|채용\s*공고|수요\s*조사|가맹점\s*자격\s*확인/.test(title)) return [];
    var spaceNotice = /입주\s*(?:기업|업체|모집|공간)|입주(?:할|를 희망)|시설\s*[ㆍ·]\s*공간\s*[ㆍ·]\s*보육/.test(title + ' ' + category);
    if (spaceNotice && !/교육생\s*모집|컨설팅\s*지원|기술개발\s*지원/.test(title)) return [];
    var labels = category.split(/[|,/;·ㆍ]/).map(function (label) {
      return categoryPurpose.get(label.replace(/\s+/g,''));
    });
    var scope = [item.summary,item.target].filter(Boolean).join(' ');
    var overseasMarketing = /(?:해외|글로벌|수출)\s*(?:판로(?:\s*개척)?|마케팅|홍보(?:\s*지원)?|온라인\s*(?:판매|입점))/g;
    var matches = Object.keys(terms).filter(function (p) {
      if (p === 'export') return isExportNotice(item,category);
      if (p === 'marketing') {
        return labels.includes(p) ||
          terms[p].test((title + ' ' + category).replace(overseasMarketing,' ')) ||
          explicitSupport[p].test(scope.replace(overseasMarketing,' '));
      }
      return labels.includes(p) || terms[p].test(title + ' ' + category) || explicitSupport[p].test(scope);
    });
    // Classify all fields before filtering. A multi-field notice requires every field to be selected.
    return matches.every(function (p) { return selected.includes(p); }) ? matches : [];
  }

  function audienceFits(item, answers) {
    var sector = answers.industry;
    var target = String(item.target || '').split(/※|우대 대상|제외 대상|지원\s*제외/)[0];
    var targetParts = target.split('☞');
    var applicant = targetParts.length > 1 ? targetParts.slice(1).join(' ') : target;
    var operatorTarget = /^(?:(?:대학(?:교)?|연구기관|비영리법인|지자체|공공기관|교육기관|협회)(?:\s*(?:및|또는|[,ㆍ·/])\s*)?)+$/;
    if (operatorTarget.test(applicant.trim()) || /(?:기관|대학)\s*(?:만 신청|전용|한정)/.test(applicant)) return false;
    var title = item.title;
    var foodOrShop = sector === 'food' || sector === 'retail' || sector === 'service';
    // Technology used in a shop is distinct from programs for technology producers.
    var industrialTitle = /스마트\s*공장|스마트제조|소공인\s*특화\s*지원\s*센터|소공인\s*집적지|제조\s*공정|자동차\s*(?:부품|대체부품)|공정\s*자동화|산업용\s*로봇|도축장|집유장/;
    var industrialApplicant = /제조\s*(?:업체|기업|소공인|사업자)|제조업\s*(?:영위|분야|사업자)|도축업|집유업|뿌리\s*기업/;
    var specialistApplicant = /(?:디지털\s*헬스케어|의료기기|반도체|바이오|전기장비|자동차\s*부품|인공지능)\s*(?:분야|관련|기반)?\s*(?:중소|창업)?\s*(?:기업|업체|제조)/;
    if (foodOrShop && (industrialTitle.test(title) || industrialApplicant.test(applicant) || specialistApplicant.test(applicant))) {
      return /(?:음식점|카페|외식업|소매업|서비스업|소상공인\s*전체)\s*(?:도\s*신청|포함|또는|및)/.test(applicant);
    }
    return true;
  }
  async function load(request, now) {
    request = request || fetch; now = now == null ? Date.now() : now;
    return Promise.all(Object.keys(sources).map(async function (id) {
      try {
        var response = await request(base + id + '.json?v=' + now, { cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer', signal:AbortSignal.timeout(12000) });
        if (!response.ok) throw new Error('응답 오류');
        var data = await response.json();
        if (!Array.isArray(data.items) || !MatchEngine.recent(data.updatedAt,now,MatchEngine.DAY)) throw new Error('갱신 지연');
        return { id:id, name:sources[id], updatedAt:data.updatedAt, items:data.items, stale:!MatchEngine.recent(data.updatedAt,now,2*3600000) };
      } catch (error) { return { id:id, name:sources[id], error:true, items:[] }; }
    }));
  }
  function recommend(feeds, answers, now) {
    now = now == null ? Date.now() : now;
    var ranked = [];
    feeds.filter(function (f) { return !f.error; }).forEach(function (feed) {
      feed.items.forEach(function (item) {
        if (!item || typeof item.title !== 'string' || !item.title.trim() || !MatchEngine.isOpen(item,now) || !MatchEngine.recent(item.verifiedAt,now,MatchEngine.DAY)) return;
        var matched = purposeMatches(item,answers.purposes || []);
        if (!matched.length) return;
        var eligible = MatchEngine.eligibility(item,answers);
        if (!eligible || !audienceFits(item,answers)) return;
        ranked.push({ item:item, source:feed.name, reasons:eligible.reasons.concat(matched.map(function (p) { return MatchEngine.labels.purpose[p]; })),
          checks:eligible.checks, stale:feed.stale, score:matched.length*3 + eligible.reasons.length });
      });
    });
    var ids = new Set(), titles = new Set();
    return ranked.sort(function (a,b) { return b.score-a.score || a.item.end.localeCompare(b.item.end) || Date.parse(b.item.verifiedAt)-Date.parse(a.item.verifiedAt); }).filter(function (row) {
      var id = MatchEngine.noticeId(row.item.url), title = MatchEngine.titleKey(row.item.title) + '|' + row.item.start + '|' + row.item.end;
      if (ids.has(id) || titles.has(title)) return false;
      ids.add(id); titles.add(title); return true;
    });
  }
  var issuerGroups = {
    central:'중앙정부', local:'지자체', partner:'관계기관', unknown:'기관 확인 필요'
  };
  function issuerGroup(item) {
    var issuer = (item.issuer || '').replace(/\s+/g, '');
    var issuerType = (item.issuerType || '').replace(/\s+/g, '');
    if (/^(중앙정부|중앙부처|중앙행정기관|정부부처)$/.test(issuerType) ||
        /^(중소벤처기업부|과학기술정보통신부|산업통상자원부|산업통상부|고용노동부|농림축산식품부|해양수산부|문화체육관광부|행정안전부|국토교통부|기후에너지환경부|환경부|교육부|보건복지부|기획재정부|재정경제부|기획예산처|외교부|법무부|국방부|여성가족부|성평등가족부|통일부|금융위원회|식품의약품안전처|특허청|지식재산처|조달청|국세청|관세청|산림청|농촌진흥청|질병관리청)$/.test(issuer) ||
        /지방중소벤처기업청$/.test(issuer)) return 'central';
    if (/^(지자체|지방자치단체|광역자치단체|기초자치단체)$/.test(issuerType) ||
        /^(서울특별시|세종특별자치시|부산광역시|대구광역시|인천광역시|광주광역시|대전광역시|울산광역시|경기도|강원도|강원특별자치도|충청북도|충청남도|전라북도|전북특별자치도|전라남도|경상북도|경상남도|제주도|제주특별자치도)(청)?$/.test(issuer) ||
        /^[가-힣]{2,16}(시청|군청|구청)$/.test(issuer) ||
        /^(?:[가-힣]+도|[가-힣]+시)[가-힣]{2,12}(?:시|군|구)$/.test(issuer)) return 'local';
    if (/^(공공기관|공공|민간|민간기관|유관기관|대학|교육기관)$/.test(issuerType) ||
        /(?:공단|공사|진흥원|진흥공단|재단|협회|연구원|대학교|상공회의소|테크노파크|창조경제혁신센터|산학협력단|중앙회|은행|센터)$/.test(issuer)) return 'partner';
    return 'unknown';
  }
  function compareDeadlines(a,b) {
    var dateOrder = a.item.end.localeCompare(b.item.end);
    if (dateOrder) return dateOrder;
    if (a.item.endAt && b.item.endAt) return Date.parse(a.item.endAt) - Date.parse(b.item.endAt);
    return Number(!a.item.endAt) - Number(!b.item.endAt);
  }
  function deadlineDays(end,today) {
    // Compare calendar dates, not the remaining number of 24-hour intervals.
    return (Date.parse(end) - Date.parse(today)) / MatchEngine.DAY;
  }
  function append(parent,tag,text) { var el = document.createElement(tag); el.textContent = text; parent.appendChild(el); return el; }
  var revision = 0;
  async function render(container,answers) {
    var token = ++revision;
    container.replaceChildren();
    append(container,'h2','접수 중인 공식 공고');
    var status = append(container,'p','최신 공고를 확인하고 있어요.');
    status.setAttribute('role','status');
    var refresh = append(container,'button','공고 새로 확인'); refresh.type='button'; refresh.className='btn btn-ghost'; refresh.disabled=true;
    refresh.addEventListener('click',function () { render(container,answers); });
    var feeds = await load();
    if (!container.isConnected || token !== revision) return;
    refresh.disabled=false;
    var good = feeds.filter(function (f) { return !f.error; });
    status.textContent = good.length ? '선택하신 지원 분야와 입력 조건에 맞는 신청 검토 후보입니다. 최종 자격은 원문에서 확인해 주세요.' : '최신 데이터를 확인할 수 없어요. 기관별 갱신 지연 또는 통신 오류입니다. 다시 확인해 주세요.';
    feeds.forEach(function (f) {
      append(container,'p',f.name + ': ' + (f.error ? '확인 실패 · 24시간이 지난 데이터는 표시하지 않음' : new Date(f.updatedAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'}) + ' 수집' + (f.stale ? ' · 갱신 지연 (2시간 초과)' : '')));
    });
    if (!good.length) return;
    var now = Date.now();
    var today = MatchEngine.today(now);
    var cards = recommend(good,answers,now).sort(compareDeadlines);
    append(container,'p','신청 검토 후보 ' + cards.length + '건 · 마감·미접수·확인 기한 초과 공고 제외');
    if (good.length && !cards.length) append(container,'p','선택 조건에서 확인된 공고가 없어요. 모든 기관의 전체 공고를 뜻하지는 않습니다.');
    var lists = Object.keys(issuerGroups).reduce(function (groups,key) {
      groups[key] = [];
      return groups;
    }, {});
    var tabs = append(container,'div','');
    tabs.className = 'tabs issuer-tabs';
    tabs.setAttribute('role','group');
    tabs.setAttribute('aria-label','공고 기관 구분');
    var unknownTab = append(container,'div','');
    var groupStatus = append(container,'p','');
    groupStatus.className = 'group-desc';
    groupStatus.setAttribute('role','status');
    var buttons = {};
    cards.forEach(function (row) {
      var card = append(container,'article',''); card.className='prog'; card.hidden = true;
      lists[issuerGroup(row.item)].push(card);
      var days = deadlineDays(row.item.end,today);
      var label = days === 0 ? '오늘 마감' : 'D-' + days + ' · ' + days + '일 남음';
      append(card,'span',(days <= 3 ? '마감 임박 · ' : '') + label).className = days <= 3 ? 'deadline urgent-deadline' : 'deadline';
      append(card,'h3',row.item.title);
      if (row.item.issuer) append(card,'p','소관·주관기관: ' + row.item.issuer);
      if (row.item.operator && row.item.operator !== row.item.issuer) append(card,'p','수행기관: ' + row.item.operator);
      if (row.item.category) append(card,'p','지원 분야: ' + row.item.category);
      if (row.item.summary && row.item.summary !== row.item.target) append(card,'p','사업 개요: ' + row.item.summary);
      append(card,'p',row.source + ' · 접수 ' + row.item.start + ' ~ ' + row.item.end + (row.item.endAt ? ' (' + new Date(row.item.endAt).toLocaleTimeString('ko-KR',{timeZone:'Asia/Seoul'}) + ' 마감)' : ' · 마감 시각 원문 확인'));
      append(card,'p','추천 근거: ' + row.reasons.join(' · ')).className = 'why';
      append(card,'p','신청 대상: ' + (row.item.target || '제공 정보 없음 · 원문 확인'));
      if (row.item.years) append(card,'p','업력: ' + row.item.years);
      append(card,'p','확인 필요: ' + row.checks.join(' / '));
      append(card,'p','원문 링크 확인: ' + new Date(row.item.verifiedAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'}));
      var link = append(card,'a','공고 원문 보기'); link.className='link-btn'; link.href=row.item.url; link.target='_blank'; link.rel='noopener noreferrer'; link.referrerPolicy='no-referrer';
    });
    Object.keys(lists).forEach(function (key) {
      var count = lists[key].length;
      if (key === 'unknown' && !count) return;
      var button = append(key === 'unknown' ? unknownTab : tabs,'button',issuerGroups[key]);
      button.className = 'tab';
      button.type = 'button';
      button.setAttribute('aria-pressed','false');
      append(button,'small',count.toLocaleString('ko-KR') + '건');
      buttons[key] = button;
      button.addEventListener('click',function () {
        Object.keys(buttons).forEach(function (group) {
          buttons[group].setAttribute('aria-pressed',String(group === key));
          lists[group].forEach(function (card) { card.hidden = group !== key; });
        });
        groupStatus.textContent = count ? issuerGroups[key] + ' 공고 ' + count + '건 · 마감 임박 순' :
          issuerGroups[key] + '에서 확인된 맞춤 공고가 없어요.';
      });
    });
    groupStatus.textContent = '기관 구분을 누르면 해당 공고와 원문 링크를 볼 수 있어요.';
  }
  return { render:render, load:load, recommend:recommend };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = OfficialAnnouncements;
