/* 공개 공고만 요청하며 설문 답변은 기기 안에서 비교합니다. */
var OfficialAnnouncements = (function () {
  'use strict';
  var base = 'https://raw.githubusercontent.com/shhan119-commits/gov-support-app/main/data/';
  var sources = { sbiz24:'소상공인24', bizinfo:'기업마당', kstartup:'K-Startup' };
  var terms = {
    fund:/금융|융자|보증|자금|사업화/, training:/교육|컨설팅|멘토링|자문|특강|설명회/,
    marketing:/판로|마케팅|내수|홍보|전시/, digital:/디지털|스마트|온라인|인공지능|\bAI\b/i,
    export:/수출|해외|글로벌/, tech:/기술|연구개발|실증|시제품|R&D/i,
    hire:/인력|채용|고용/, restart:/재도전|재창업|재기|채무|폐업/
  };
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
        var matched = (answers.purposes || []).filter(function (p) { return terms[p]?.test(item.category + ' ' + item.title); });
        if (!matched.length) return;
        var eligible = MatchEngine.eligibility(item,answers);
        if (!eligible) return;
        ranked.push({ item:item, source:feed.name, reasons:eligible.reasons.concat(matched.map(function (p) { return MatchEngine.labels.purpose[p]; })),
          checks:eligible.checks, stale:feed.stale, score:matched.length*3 + eligible.reasons.length });
      });
    });
    var ids = new Set(), titles = new Set();
    return ranked.sort(function (a,b) { return b.score-a.score || a.item.end.localeCompare(b.item.end) || Date.parse(b.item.verifiedAt)-Date.parse(a.item.verifiedAt); }).filter(function (row) {
      var id = MatchEngine.noticeId(row.item.url), title = MatchEngine.titleKey(row.item.title) + '|' + row.item.start + '|' + row.item.end;
      if (ids.has(id) || titles.has(title)) return false;
      ids.add(id); titles.add(title); return true;
    }).slice(0,20);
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
    status.textContent = good.length ? '입력 조건으로 추린 신청 검토 후보입니다. 최종 자격은 원문에서 확인해 주세요.' : '최신 데이터를 확인할 수 없어요. 기관별 갱신 지연 또는 통신 오류입니다. 다시 확인해 주세요.';
    feeds.forEach(function (f) {
      append(container,'p',f.name + ': ' + (f.error ? '확인 실패 · 24시간이 지난 데이터는 표시하지 않음' : new Date(f.updatedAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'}) + ' 수집' + (f.stale ? ' · 갱신 지연 (2시간 초과)' : '')));
    });
    if (!good.length) return;
    var cards = recommend(good,answers);
    append(container,'p','신청 검토 후보 ' + cards.length + '건 · 마감·미접수·확인 기한 초과 공고 제외');
    if (good.length && !cards.length) append(container,'p','선택 조건에서 확인된 공고가 없어요. 모든 기관의 전체 공고를 뜻하지는 않습니다.');
    cards.forEach(function (row) {
      var card = append(container,'article',''); card.className='prog';
      append(card,'h3',row.item.title);
      append(card,'p',row.source + ' · 접수 ' + row.item.start + ' ~ ' + row.item.end + (row.item.endAt ? ' (' + new Date(row.item.endAt).toLocaleTimeString('ko-KR',{timeZone:'Asia/Seoul'}) + ' 마감)' : ' · 마감 시각 원문 확인'));
      append(card,'p',row.reasons.join(', '));
      append(card,'p','신청 대상: ' + (row.item.target || '제공 정보 없음 · 원문 확인'));
      if (row.item.years) append(card,'p','업력: ' + row.item.years);
      append(card,'p','확인 필요: ' + row.checks.join(' / '));
      append(card,'p','원문 링크 확인: ' + new Date(row.item.verifiedAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'}));
      var link = append(card,'a','공고 원문 보기'); link.className='link-btn'; link.href=row.item.url; link.target='_blank'; link.rel='noopener noreferrer'; link.referrerPolicy='no-referrer';
    });
  }
  return { render:render, load:load, recommend:recommend };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = OfficialAnnouncements;
