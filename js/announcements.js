/* 공개 공고를 내려받고 설문 답변과의 비교는 브라우저에서 수행합니다. */
var OfficialAnnouncements = (function () {
  'use strict';
  var base = 'https://raw.githubusercontent.com/shhan119-commits/gov-support-app/main/data/';
  var sources = { sbiz24: '소상공인24', bizinfo: '기업마당', kstartup: 'K-Startup' };
  var purposeTerms = {
    fund: /금융|융자|보증|자금|사업화/,
    training: /교육|컨설팅|멘토링|자문/,
    marketing: /판로|마케팅|내수|홍보|전시/,
    digital: /디지털|스마트|온라인/,
    export: /수출|해외|글로벌/,
    tech: /기술|연구개발|실증|R&D/i,
    hire: /인력|채용|고용/,
    restart: /재도전|재창업|재기|채무/
  };
  var regionNames = ['서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종',
    '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'];
  var maxFeedAge = 2 * 60 * 60 * 1000;

  function isNoticeUrl(value) {
    try {
      var url = new URL(value);
      if (url.protocol !== 'https:') return false;
      var host = url.hostname.replace(/^www\./, '');
      if (host === 'bizinfo.go.kr') {
        return ['/sii/siia/selectSIIA200Detail.do', '/web/lay1/bbs/S1T122C128/AS/74/view.do'].includes(url.pathname) &&
          /^PBLN_\d+$/.test(url.searchParams.get('pblancId') || '');
      }
      if (host === 'k-startup.go.kr') {
        return /^\/web\/contents\/bizpbanc-(ongoing|deadline)\.do$/.test(url.pathname) &&
          /^\d+$/.test(url.searchParams.get('pbancSn') || '');
      }
      return host === 'sbiz24.kr' && url.pathname === '/' && /^#\/(?:pbanc|lcgPbanc)\/\d+$/.test(url.hash);
    } catch (error) {
      return false;
    }
  }

  function load() {
    return Promise.all(Object.keys(sources).map(async function (id) {
      try {
        var response = await fetch(base + id + '.json', {
          cache: 'no-cache', signal: AbortSignal.timeout(8000)
        });
        if (!response.ok) return null;
        var data = await response.json();
        var age = Date.now() - Date.parse(data.updatedAt);
        if (!Array.isArray(data.items) || !Number.isFinite(age) || age > maxFeedAge || age < -60000) return null;
        return { name: sources[id], updatedAt: data.updatedAt, items: data.items };
      } catch (error) {
        return null;
      }
    }));
  }

  function recommend(feeds, answers) {
    var region = regionNames.find(function (name) { return answers.region.startsWith(name); });
    var today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
    var ranked = [];
    feeds.forEach(function (feed) {
      feed.items.forEach(function (item) {
        var checkedAge = Date.now() - Date.parse(item.verifiedAt);
        if (!Number.isFinite(checkedAge) || checkedAge < -60000 || checkedAge > 24 * 60 * 60 * 1000) return;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(item.start) || !/^\d{4}-\d{2}-\d{2}$/.test(item.end) ||
            item.start > today || item.end < today || !isNoticeUrl(item.url)) return;
        var national = /전국/.test(item.region);
        var regions = regionNames.filter(function (name) { return item.region.includes(name); });
        if (region && regions.length && !national && !regions.includes(region)) return;
        var reasons = [];
        if (region && regions.includes(region)) reasons.push('사업장 지역 일치');
        if (national) reasons.push('전국 대상');
        var matched = (answers.purposes || []).filter(function (purpose) {
          return purposeTerms[purpose]?.test(item.category + ' ' + item.title);
        });
        matched.forEach(function (purpose) { reasons.push(MatchEngine.labels.purpose[purpose]); });
        if (matched.length === 0) return;
        ranked.push({ item: item, source: feed.name, reasons: reasons, score: matched.length * 3 + Number(regions.includes(region)) });
      });
    });
    var seen = new Set();
    return ranked.sort(function (a, b) {
      return b.score - a.score || a.item.end.localeCompare(b.item.end);
    }).filter(function (row) {
      var key = row.item.title.replace(/[\s\p{P}]/gu, '') + row.item.end;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 10);
  }

  function append(parent, tag, value) {
    var element = document.createElement(tag);
    element.textContent = value;
    parent.appendChild(element);
    return element;
  }

  async function render(container, answers) {
    append(container, 'h2', '접수 중인 공식 공고');
    var status = append(container, 'p', '최신 공고를 확인하고 있어요.');
    var feeds = (await load()).filter(Boolean);
    if (!container.isConnected) return;
    if (!feeds.length) {
      status.textContent = '최신 공식 공고를 확인할 수 없어요. 잠시 후 다시 시도해 주세요.';
      return;
    }
    var cards = recommend(feeds, answers);
    status.textContent = '조건에 맞는 공고 ' + cards.length + '건 · ' + feeds.map(function (feed) {
      return feed.name + ' ' + new Date(feed.updatedAt).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });
    }).join(' · ') + ' 기준';
    if (!cards.length) append(container, 'p', '선택하신 지원 분야에서 원문까지 확인된 접수 중 공고가 없어요.');
    cards.forEach(function (row) {
      var card = append(container, 'article', '');
      card.className = 'prog';
      append(card, 'h3', row.item.title);
      append(card, 'p', row.source + ' · 마감 ' + row.item.end + ' · ' + row.reasons.join(', '));
      var eligibility = [row.item.years, row.item.target].filter(Boolean).join(' · ');
      append(card, 'p', eligibility ? '자격 확인 필요 · ' + eligibility : '자격 확인 필요');
      var link = append(card, 'a', '공고 원문 보기');
      link.className = 'link-btn';
      link.href = row.item.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    });
  }

  return { render: render };
})();
