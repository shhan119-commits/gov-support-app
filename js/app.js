/* ==========================================================
 * 화면 로직: 질문 흐름, 입력 검증, 결과 화면
 * ========================================================== */
(function () {
  'use strict';

  var view = document.getElementById('view');
  var restartBtn = document.getElementById('restartBtn');
  var STORE_KEY = 'gov-support-answers-v1';

  var state = {
    screen: 'intro',   // intro | step | result
    step: 0,
    answers: {},
    tab: 'central'
  };

  /* ---------- 질문 목록 ---------- */
  var STEPS = [
    {
      key: 'region', type: 'single', grid: true,
      q: '사업장이 있는 지역을 골라 주세요',
      help: '주로 사업을 하시는 시·도를 하나 선택해 주세요.',
      options: REGION_LIST.map(function (r) { return { v: r, l: r }; })
    },
    {
      key: 'sigungu', type: 'text',
      q: '사업장이 있는 시·군·구는 어디인가요?',
      help: '예: 천안시, 해운대구, 달성군. 정확하지 않으면 가까운 지역 이름을 적어 주세요.'
    },
    {
      key: 'status', type: 'single',
      q: '지금 사업 상태는 어떠세요?',
      options: [
        { v: 'pre', l: '예비창업자', d: '아직 사업을 시작하지 않았어요' },
        { v: 'run', l: '운영 중', d: '지금 사업을 하고 있어요' },
        { v: 're', l: '재창업 준비', d: '폐업을 경험하고 다시 시작하려고 해요' }
      ]
    },
    {
      key: 'industry', type: 'single',
      q: '주로 하시는 업종은 무엇인가요?',
      options: [
        { v: 'food', l: '음식·카페' },
        { v: 'retail', l: '소매·온라인 쇼핑' },
        { v: 'service', l: '미용·숙박·교육 등 서비스' },
        { v: 'tech', l: '제조·기술·IT' },
        { v: 'build', l: '건설·운송·생산' },
        { v: 'other', l: '기타 또는 아직 정하지 않음' }
      ]
    },
    {
      key: 'years', type: 'single',
      q: '사업을 시작하신 지 얼마나 되셨나요?',
      help: '아직 시작 전이라면 "아직 시작 전"을 골라 주세요.',
      options: [
        { v: 'none', l: '아직 시작 전이에요' },
        { v: 'under1', l: '1년 미만' },
        { v: '1-3', l: '1년 ~ 3년' },
        { v: '3-7', l: '3년 ~ 7년' },
        { v: '7+', l: '7년 이상' }
      ]
    },
    {
      key: 'revenue', type: 'single',
      q: '최근 1년 연 매출은 대략 어느 정도인가요?',
      help: '정확하지 않아도 괜찮아요. 대략의 구간을 골라 주세요.',
      options: [
        { v: 'none', l: '아직 매출이 없어요' },
        { v: 'under1', l: '1억 원 미만' },
        { v: '1-5', l: '1억 원 ~ 5억 원' },
        { v: 'over5', l: '5억 원 이상' }
      ]
    },
    {
      key: 'employees', type: 'single',
      q: '함께 일하는 직원은 몇 명인가요?',
      help: '대표님을 제외한 상시 근로자 기준으로 골라 주세요.',
      options: [
        { v: '0', l: '대표 혼자 일해요' },
        { v: '1-4', l: '1 ~ 4명' },
        { v: '5-9', l: '5 ~ 9명' },
        { v: '10+', l: '10명 이상' }
      ]
    },
    {
      key: 'age', type: 'single',
      q: '대표자의 나이는 어떻게 되세요?',
      options: [
        { v: 'youth', l: '만 39세 이하' },
        { v: 'middle', l: '40세 ~ 59세' },
        { v: 'senior', l: '60세 이상' }
      ]
    },
    {
      key: 'traits', type: 'multi', exclusive: 'none',
      q: '해당하시는 내용을 모두 골라 주세요',
      help: '해당 사항이 없으면 "해당 없음"을 골라 주세요.',
      options: [
        { v: 'female', l: '여성 대표' },
        { v: 'disabled', l: '장애인' },
        { v: 'multicultural', l: '다문화 가정·외국인' },
        { v: 'lowincome', l: '저소득·취약계층' },
        { v: 'social', l: '사회적 가치를 실천 중' },
        { v: 'closed', l: '이전에 폐업한 경험이 있어요' },
        { v: 'none', l: '해당 없음' }
      ]
    },
    {
      key: 'purposes', type: 'multi',
      q: '어떤 도움을 받고 싶으세요?',
      help: '필요한 것을 하나 이상 골라 주세요. 여러 개를 골라도 됩니다.',
      options: [
        { v: 'fund', l: '정책자금·대출 보증', d: '운영이나 시설에 쓸 돈이 필요해요' },
        { v: 'training', l: '교육·컨설팅', d: '경영이나 창업 공부가 필요해요' },
        { v: 'marketing', l: '마케팅·판로', d: '손님과 판매처를 늘리고 싶어요' },
        { v: 'digital', l: '디지털 전환·AI 활용', d: '키오스크, 온라인, AI 도구를 도입하고 싶어요' },
        { v: 'export', l: '수출·해외 진출', d: '해외에 판매하고 싶어요' },
        { v: 'tech', l: '기술개발·시제품', d: '제품이나 기술을 만들고 싶어요' },
        { v: 'hire', l: '직원 채용·고용', d: '사람을 뽑거나 훈련시키고 싶어요' },
        { v: 'restart', l: '재기·채무 정리', d: '빚을 줄이고 다시 시작하고 싶어요' }
      ]
    },
  ];

  /* ---------- 유틸 ---------- */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function storeSave(data) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch (e) { /* 저장 불가 환경이면 무시 */ }
  }
  function storeLoad() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function storeClear() {
    try { localStorage.removeItem(STORE_KEY); } catch (e) { /* 무시 */ }
  }

  function focusHeading() {
    var h = view.querySelector('h1');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: false }); }
  }

  function scrollTop() {
    try { window.scrollTo(0, 0); } catch (e) { /* 무시 */ }
  }

  function setRestartVisible(show) { restartBtn.hidden = !show; }

  /* ---------- 시작 화면 ---------- */
  function renderIntro() {
    state.screen = 'intro';
    setRestartVisible(false);
    var saved = storeLoad();
    var resumeHtml = saved && saved.region
      ? '<button class="btn btn-ghost" type="button" data-action="resume">지난번 결과 다시 보기</button>'
      : '';

    view.innerHTML =
      '<section class="hero" aria-labelledby="home-title">' +
        '<span class="hero-tag">재도전사관학교 제공</span>' +
        '<h1 id="home-title">나에게 맞는<br>정부지원사업 찾기</h1>' +
        '<p>몇 가지만 답하시면 중앙정부, 지자체, 관련기관의 지원사업 중에서 내 사업에 맞는 것을 골라 드립니다.</p>' +
        '<div class="hero-art" aria-hidden="true">' +
          '<img class="hero-char" src="assets/brand/master-character.png" alt="" onerror="this.remove()">' +
          heroSvg() +
        '</div>' +
      '</section>' +
      '<section class="steps-preview" aria-label="진행 순서">' +
        '<h2>이렇게 진행돼요 (약 1분)</h2>' +
        '<ol>' +
          '<li><span class="n">1</span>사업장 지역과 사업 상태</li>' +
          '<li><span class="n">2</span>업종, 업력, 매출, 직원 수</li>' +
          '<li><span class="n">3</span>대표자 나이와 해당 사항</li>' +
          '<li><span class="n">4</span>필요한 도움 고르기</li>' +
          '<li><span class="n">5</span>맞는 지원사업 결과 확인</li>' +
        '</ol>' +
      '</section>' +
      '<div class="start-cta">' +
        '<button class="btn btn-primary" type="button" data-action="start">지금 시작하기</button>' +
        resumeHtml +
      '</div>' +
      '<p class="start-note">질문에 답하지 않으면 다음 질문으로 넘어갈 수 없어요.</p>';

    scrollTop();
    focusHeading();
  }

  function heroSvg() {
    return '' +
      '<svg viewBox="0 0 320 180" role="img" aria-label="문서와 돋보기, 체크 표시 일러스트">' +
        '<rect x="70" y="20" width="150" height="130" rx="16" fill="#FFFFFF" opacity=".95"/>' +
        '<rect x="92" y="50" width="106" height="10" rx="5" fill="#C9D6EA"/>' +
        '<rect x="92" y="72" width="80" height="10" rx="5" fill="#C9D6EA"/>' +
        '<rect x="92" y="94" width="96" height="10" rx="5" fill="#C9D6EA"/>' +
        '<circle cx="232" cy="110" r="42" fill="#E9A820"/>' +
        '<circle cx="232" cy="110" r="28" fill="#FFF4D6"/>' +
        '<path d="M218 110 l10 10 l20 -22" fill="none" stroke="#0B2545" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<rect x="262" y="140" width="34" height="10" rx="5" transform="rotate(45 262 140)" fill="#0B2545"/>' +
        '<circle cx="40" cy="40" r="6" fill="#E9A820" opacity=".8"/>' +
        '<circle cx="290" cy="30" r="4" fill="#FFFFFF" opacity=".7"/>' +
      '</svg>';
  }

  /* ---------- 질문 화면 ---------- */
  function renderStep(i) {
    state.screen = 'step';
    state.step = i;
    setRestartVisible(true);

    var step = STEPS[i];
    var total = STEPS.length;
    var pct = Math.round((i / total) * 100);
    var answer = state.answers[step.key];

    var body = '';

    if (step.type === 'single') {
      body += '<div class="options' + (step.grid ? ' grid' : '') + '" role="radiogroup" aria-label="' + esc(step.q) + '">';
      step.options.forEach(function (o) {
        var on = answer === o.v;
        body += optionHtml(o, on, false);
      });
      body += '</div>';
    } else if (step.type === 'multi') {
      var picked = Array.isArray(answer) ? answer : [];
      body += '<div class="options" role="group" aria-label="' + esc(step.q) + '">';
      step.options.forEach(function (o) {
        body += optionHtml(o, picked.indexOf(o.v) >= 0, true);
      });
      body += '</div>';
    } else if (step.type === 'text') {
      body +=
        '<div class="field">' +
          '<label for="fSigungu">시·군·구 이름</label>' +
          '<input id="fSigungu" type="text" autocomplete="off" maxlength="12" placeholder="예: 천안시" value="' + esc(answer || '') + '">' +
          '<p class="hint">두 글자 이상 입력해 주세요.</p>' +
        '</div>';
    }

    var isLast = i === total - 1;
    var nextText = isLast ? '맞춤 결과 보기' : '다음';

    view.innerHTML =
      '<section class="card" aria-labelledby="qtitle">' +
        '<div class="progress-row"><span>' + (i + 1) + ' / ' + total + ' 단계</span><span>' + pct + '%</span></div>' +
        '<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '">' +
          '<i style="--p:' + pct + '%"></i></div>' +
        '<h1 class="q" id="qtitle">' + esc(step.q) + '</h1>' +
        (step.help ? '<p class="help">' + esc(step.help) + '</p>' : '') +
        body +
        '<p class="error" id="err" role="alert"></p>' +
        '<div class="nav">' +
          '<button class="btn btn-ghost" type="button" data-action="prev">이전</button>' +
          '<button class="btn btn-primary" type="button" data-action="next">' + nextText + '</button>' +
        '</div>' +
      '</section>';

    scrollTop();
    focusHeading();
  }

  function optionHtml(o, on, multi) {
    return '<button type="button" class="opt' + (multi ? ' multi' : '') + (on ? ' on' : '') + '"' +
      ' role="' + (multi ? 'checkbox' : 'radio') + '" aria-checked="' + (on ? 'true' : 'false') + '"' +
      ' data-v="' + esc(o.v) + '">' +
      '<span class="mark" aria-hidden="true">' + (on ? '✓' : '') + '</span>' +
      '<span><b>' + esc(o.l) + '</b>' + (o.d ? '<small>' + esc(o.d) + '</small>' : '') + '</span>' +
      '</button>';
  }

  function showError(msg, focusId) {
    var el = document.getElementById('err');
    if (el) el.textContent = msg;
    if (focusId) {
      var target = document.getElementById(focusId);
      if (target) target.focus();
    }
  }

  /* ---------- 입력 검증 (통과해야 다음으로 이동) ---------- */
  function validateCurrent() {
    var step = STEPS[state.step];
    var a = state.answers;

    if (step.type === 'single') {
      if (!a[step.key]) { showError('먼저 하나를 골라 주셔야 다음으로 넘어갈 수 있어요.'); return false; }
      return true;
    }

    if (step.type === 'text') {
      var sg = (document.getElementById('fSigungu').value || '').trim();
      if (sg.length < 2) { showError('시·군·구 이름을 두 글자 이상 입력해 주셔야 다음으로 넘어갈 수 있어요.', 'fSigungu'); return false; }
      a[step.key] = sg;
      return true;
    }

    if (step.type === 'multi') {
      if (!Array.isArray(a[step.key]) || a[step.key].length === 0) {
        showError('하나 이상 골라 주셔야 다음으로 넘어갈 수 있어요.');
        return false;
      }
      return true;
    }

    return true;
  }

  /* ---------- 결과 화면 ---------- */
  function renderResult() {
    state.screen = 'result';
    setRestartVisible(true);

    var a = state.answers;
    var list = MatchEngine.run(a, PROGRAMS, LOCAL_TEMPLATES);
    var groups = { central: [], local: [], agency: [] };
    list.forEach(function (r) { groups[r.level].push(r); });

    var tabs = [
      { key: 'central', title: '중앙정부', desc: '중앙부처 사업' },
      { key: 'local', title: '지자체', desc: '시·도 사업' },
      { key: 'agency', title: '관련기관', desc: '공공기관 사업' }
    ];
    if (!groups[state.tab]) state.tab = 'central';

    var tabHtml = tabs.map(function (t) {
      var sel = state.tab === t.key;
      return '<button class="tab" type="button" role="tab" aria-selected="' + sel + '" data-tab="' + t.key + '">' +
        t.title + ' ' + groups[t.key].length + '건<small>' + t.desc + '</small></button>';
    }).join('');

    var current = groups[state.tab];
    var cardsHtml = current.length
      ? current.map(cardHtml).join('')
      : '<div class="empty">지금 조건으로는 이 분류에 맞는 사업이 없어요.<br>다른 탭을 보시거나, 정보를 수정해 다시 확인해 보세요.</div>';

    var chips = [
      STATUS_NAME(a.status), INDUSTRY_NAME(a.industry), a.region
    ].filter(Boolean).map(function (c) { return '<span class="chip">' + esc(c) + '</span>'; }).join('');

    view.innerHTML =
      '<section class="result-head" aria-labelledby="rtitle">' +
        '<h1 id="rtitle">나에게 맞는<br>지원사업 ' + list.length + '건을 찾았어요</h1>' +
        '<p>매우 높음, 높음 순으로 보여 드려요.</p>' +
        '<div class="chips">' + chips + '</div>' +
      '</section>' +
      '<section id="official-announcements" aria-live="polite"></section>' +
      '<h2>지원사업 유형 안내</h2>' +
      '<p class="group-desc">이 영역의 링크는 기관의 사업 안내나 공고 목록으로 연결됩니다.</p>' +
      '<nav class="tabs" role="tablist" aria-label="분류 선택">' + tabHtml + '</nav>' +
      '<p class="group-desc">' + tabDesc(state.tab) + '</p>' +
      cardsHtml +
      '<section class="consult-box" aria-labelledby="ctitle">' +
        '<div class="consult-person">' +
          '<img src="assets/brand/hansangha.jpg" alt="재도전사관학교 한상하 교장" onerror="this.remove()">' +
          '<div><h2 id="ctitle">더 자세히 상담 받고 싶으세요?</h2>' +
          '<p class="consult-name">재도전사관학교 한상하 교장</p></div>' +
        '</div>' +
        '<p>신청 자격, 서류 준비, 사업계획서 방향을 카카오톡 오픈채팅으로 상담해 드립니다.</p>' +
        '<a class="btn btn-kakao" href="' + esc(APP_CONFIG.KAKAO_CONSULT_URL) + '" target="_blank" rel="noopener noreferrer">카카오톡으로 심층 상담 받기</a>' +
      '</section>' +
      '<div class="bottom-actions">' +
        '<button class="btn btn-ghost" type="button" data-action="edit">정보 수정하기</button>' +
        '<button class="btn btn-ghost" type="button" data-action="restart">처음부터 다시</button>' +
      '</div>' +
      '<p class="disclaimer">※ 이 결과는 입력하신 정보로 가능성을 보여 드리는 참고 자료입니다. 실제 신청 자격과 금액, 기간은 각 사업의 공고문과 담당기관에서 반드시 확인해 주세요. 자료 기준일: ' + esc(APP_CONFIG.DATA_BASE_DATE) + '</p>';

    OfficialAnnouncements.render(document.getElementById('official-announcements'), a);
    try { localStorage.setItem(STORE_KEY, JSON.stringify(a)); } catch (e) { /* 무시 */ }
    scrollTop();
    focusHeading();
  }

  function tabDesc(key) {
    if (key === 'central') return '중소벤처기업부, 고용노동부, 금융위원회 등 중앙부처가 운영하는 사업입니다.';
    if (key === 'local') return '사업장이 있는 시·도에서 운영하는 사업입니다. 지역마다 이름과 조건이 다를 수 있어요.';
    return '소상공인시장진흥공단, 신용보증재단 등 공공기관이 운영하는 사업입니다.';
  }

  function STATUS_NAME(k) { return k ? MatchEngine.labels.status[k] : ''; }
  function INDUSTRY_NAME(k) { return k ? MatchEngine.labels.industry[k] : ''; }

  function cardHtml(r) {
    var gradeClass = r.grade === 'high' ? 'g-high' : (r.grade === 'mid' ? 'g-mid' : '');
    var star = r.grade === 'high' ? '★★★ ' : (r.grade === 'mid' ? '★★ ' : '★ ');
    var checks = r.checks.length
      ? '<div class="check"><b>⚠ 확인할 점</b><br>' + r.checks.map(esc).join('<br>') + '</div>'
      : '';
    var reasons = r.reasons.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var docs = r.docs.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');

    return '<article class="prog ' + gradeClass + '">' +
      '<span class="badge">' + star + esc(r.gradeLabel) + '</span>' +
      '<h3>' + esc(r.name) + '</h3>' +
      '<p class="org">' + esc(r.org) + '</p>' +
      '<p class="summary">' + esc(r.summary) + '</p>' +
      '<div class="why"><b>왜 맞나요?</b><ul>' + reasons + '</ul></div>' +
      (r.deadline ? '<p class="deadline">접수 마감: ' + esc(r.deadline.replace(/-/g, '.')) + '</p>' : '') +
      (r.notice ? '<div class="notice"><b>📌 최근 공고 확인</b><br>' + esc(r.notice) + '</div>' : '') +
      checks +
      '<details><summary>지원 내용과 준비 서류 보기</summary>' +
        '<p><b>지원 내용</b><br>' + esc(r.benefit) + '</p>' +
        '<p><b>준비하실 서류</b></p><ul>' + docs + '</ul>' +
      '</details>' +
      '<a class="link-btn" href="' + esc(r.url) + '" target="_blank" rel="noopener noreferrer">기관 안내·공고 목록 보기</a>' +
    '</article>';
  }

  /* ---------- 이벤트 처리 (화면 전체 위임) ---------- */
  view.addEventListener('click', function (e) {
    var tab = e.target.closest('[data-tab]');
    if (tab) { state.tab = tab.getAttribute('data-tab'); renderResult(); return; }

    var opt = e.target.closest('.opt');
    if (opt) { handleOption(opt); return; }

    var act = e.target.closest('[data-action]');
    if (!act) return;
    var action = act.getAttribute('data-action');

    if (action === 'start') { state.answers = {}; renderStep(0); return; }
    if (action === 'resume') {
      state.answers = storeLoad() || {};
      delete state.answers.name; delete state.answers.phone; delete state.answers.agree;
      if (!state.answers.region) { renderIntro(); return; }
      renderResult(); return;
    }
    if (action === 'prev') {
      if (state.step > 0) renderStep(state.step - 1); else renderIntro();
      return;
    }
    if (action === 'next') {
      if (!validateCurrent()) return;
      if (state.step < STEPS.length - 1) { renderStep(state.step + 1); }
      else { renderResult(); }
      return;
    }
    if (action === 'edit') { renderStep(0); return; }
    if (action === 'restart') { resetAll(); }
  });

  view.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target && e.target.tagName === 'INPUT' && state.screen === 'step') {
      e.preventDefault();
      var next = view.querySelector('[data-action="next"]');
      if (next) next.click();
    }
  });

  function resetAll() {
    state.answers = {};
    state.tab = 'central';
    storeClear();
    renderIntro();
  }

  restartBtn.addEventListener('click', resetAll);

  function handleOption(el) {
    var step = STEPS[state.step];
    var v = el.getAttribute('data-v');
    if (!step) return;

    if (step.type === 'single') {
      state.answers[step.key] = v;
      renderStep(state.step);
      return;
    }

    if (step.type === 'multi') {
      var list = Array.isArray(state.answers[step.key]) ? state.answers[step.key].slice() : [];
      var idx = list.indexOf(v);
      if (idx >= 0) {
        list.splice(idx, 1);
      } else {
        if (step.exclusive && v === step.exclusive) list = [];
        else if (step.exclusive) list = list.filter(function (x) { return x !== step.exclusive; });
        list.push(v);
      }
      state.answers[step.key] = list;
      renderStep(state.step);
    }
  }

  /* ---------- 시작 ---------- */
  // 이전 버전에서 저장된 개인정보(성명·연락처·동의)가 있으면 지웁니다.
  (function purgeOldPersonal() {
    var old = storeLoad();
    if (old && (old.name || old.phone || old.agree)) {
      delete old.name; delete old.phone; delete old.agree;
      try { localStorage.setItem(STORE_KEY, JSON.stringify(old)); } catch (e) { /* 무시 */ }
    }
  })();
  renderIntro();

  // 오프라인 사용을 위한 서비스 워커 (http/https 환경에서만 등록)
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    try { navigator.serviceWorker.register('sw.js'); } catch (e) { /* 무시 */ }
  }
})();
