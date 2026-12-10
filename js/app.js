/* ==========================================================
 * 화면 로직: 질문 흐름, 입력 검증, 결과 화면
 * ========================================================== */
(function () {
  'use strict';

  var view = document.getElementById('view');
  var restartBtn = document.getElementById('restartBtn');
  var STORE_KEY = 'gov-support-answers-v2';
  var saveEnabled = false;
  var SAVE_TTL = 7 * 86400000;

  var state = {
    screen: 'intro',   // intro | step | result
    step: 0,
    answers: {},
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
      help: '예: 천안시, 해운대구, 달성군. 모르면 비워 두셔도 됩니다. 상세 주소는 입력하지 마세요.'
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

  function cleanAnswers(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    var clean = {};
    for (var step of STEPS) {
      var value = data[step.key];
      if (step.type === 'text') {
        if (typeof value !== 'string' || !/^[가-힣\s]{0,20}$/.test(value)) return null;
        clean[step.key] = value.trim();
      } else if (step.type === 'multi') {
        if (!Array.isArray(value) || !value.length || value.some(function (v) { return !step.options.some(function (o) { return o.v === v; }); })) return null;
        clean[step.key] = [...new Set(value)];
      } else {
        if (!step.options.some(function (o) { return o.v === value; })) return null;
        clean[step.key] = value;
      }
    }
    return clean;
  }
  function storeSave(data) {
    var clean = cleanAnswers(data);
    if (!saveEnabled || !clean) return;
    try { localStorage.setItem(STORE_KEY, JSON.stringify({ expiresAt: Date.now() + SAVE_TTL, answers:clean })); } catch (e) { saveEnabled = false; }
  }
  function storeLoad() {
    try {
      var saved = JSON.parse(localStorage.getItem(STORE_KEY));
      if (!saved || !Number.isFinite(saved.expiresAt) || saved.expiresAt <= Date.now() || saved.expiresAt > Date.now()+SAVE_TTL+60000) { storeClear(); return null; }
      var clean = cleanAnswers(saved.answers);
      if (!clean) storeClear();
      return clean;
    } catch (e) { storeClear(); return null; }
  }
  function storeClear() {
    saveEnabled = false;
    try { localStorage.removeItem(STORE_KEY); localStorage.removeItem('gov-support-answers-v1'); } catch (e) { /* 무시 */ }
  }

  function refreshStoredAnswerActions() {
    var actions = document.getElementById('storedAnswerActions');
    if (actions) actions.innerHTML = storeLoad()
      ? '<button type="button" class="btn btn-ghost" data-action="clear-data">저장된 답변 삭제</button>'
      : '';
  }

  function focusHeading() {
    var h = view.querySelector('h1');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: false }); }
  }

  function scrollTop() {
    try { window.scrollTo(0, 0); } catch (e) { /* 무시 */ }
  }

  function setRestartVisible(show) { restartBtn.hidden = !show; }

  function setScreenLayout(screen) {
    var app = view.parentElement;
    if (app) app.setAttribute('data-screen', screen);
  }

  /* ---------- 시작 화면 ---------- */
  function renderIntro() {
    state.screen = 'intro';
    setScreenLayout('intro');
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
      '<p class="start-note">시·군·구는 생략할 수 있어요. 설문 답변은 기본 저장하지 않습니다.</p>' +
      (saved ? '<button class="btn btn-ghost" type="button" data-action="clear-data">이 기기에 저장된 답변 삭제</button>' : '');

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
  function renderStep(i, selectedValue) {
    var previousContent = selectedValue !== undefined ? view.querySelector('.step-content') : null;
    var previousScroll = previousContent ? previousContent.scrollTop : 0;
    state.screen = 'step';
    setScreenLayout('step');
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
          '<input id="fSigungu" type="text" autocomplete="off" maxlength="20" placeholder="예: 천안시" value="' + esc(answer || '') + '">' +
          '<p class="hint">시·군·구만 입력하거나 비워 두세요.</p>' +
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
        '<div class="step-content">' + body + '</div>' +
        '<p class="error" id="err" role="alert"></p>' +
        '<div class="nav">' +
          '<button class="btn btn-ghost" type="button" data-action="prev">이전</button>' +
          '<button class="btn btn-primary" type="button" data-action="next">' + nextText + '</button>' +
        '</div>' +
      '</section>';

    if (previousContent) {
      var content = view.querySelector('.step-content');
      var options = content.querySelectorAll('.opt');
      for (var option of options) {
        if (option.dataset.v === selectedValue) {
          option.focus({ preventScroll: true });
          break;
        }
      }
      content.scrollTop = previousScroll;
    } else {
      scrollTop();
      focusHeading();
    }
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
      if (sg && !/^[가-힣\s]{2,20}$/.test(sg)) { showError('시·군·구 이름만 한글로 입력하거나 비워 두세요. 상세 주소·연락처는 입력하지 마세요.', 'fSigungu'); return false; }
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
    setScreenLayout('result');
    setRestartVisible(true);

    var a = state.answers;
    var chips = [
      STATUS_NAME(a.status), INDUSTRY_NAME(a.industry), a.region
    ].filter(Boolean).map(function (c) { return '<span class="chip">' + esc(c) + '</span>'; }).join('');

    view.innerHTML =
      '<section class="result-head" aria-labelledby="rtitle">' +
        '<h1 id="rtitle">나에게 맞는 지원사업</h1>' +
        '<div class="chips">' + chips + '</div>' +
      '</section>' +
      '<section id="official-announcements" aria-live="polite"></section>' +
      '<section class="card" aria-label="답변 저장 선택"><label><input id="saveAnswers" type="checkbox"' + (saveEnabled ? ' checked' : '') + '> 이 기기에 답변을 7일 동안 저장하기 (선택)</label><p>매출 구간·연령·선택 특성을 포함합니다. 공용 기기에서는 선택하지 마세요. 선택하지 않으면 새로고침하거나 페이지를 닫을 때 답변이 사라집니다.</p><div id="storedAnswerActions"></div><p id="privacyStatus" role="status"></p></section>' +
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
      '<p class="disclaimer">※ 이 결과는 입력하신 정보로 가능성을 보여 드리는 참고 자료입니다. 실제 신청 자격과 금액, 기간은 각 사업의 공고문과 담당기관에서 반드시 확인해 주세요.</p>';

    OfficialAnnouncements.render(document.getElementById('official-announcements'), a);
    storeSave(a);
    refreshStoredAnswerActions();
    scrollTop();
    focusHeading();
  }

  function STATUS_NAME(k) { return k ? MatchEngine.labels.status[k] : ''; }
  function INDUSTRY_NAME(k) { return k ? MatchEngine.labels.industry[k] : ''; }

  /* ---------- 이벤트 처리 (화면 전체 위임) ---------- */
  view.addEventListener('click', function (e) {
    var opt = e.target.closest('.opt');
    if (opt) { handleOption(opt); return; }

    var act = e.target.closest('[data-action]');
    if (!act) return;
    var action = act.getAttribute('data-action');

    if (action === 'start') { saveEnabled = false; state.answers = {}; renderStep(0); return; }
    if (action === 'clear-data') { storeClear(); var cb = document.getElementById('saveAnswers'); if (cb) cb.checked = false; var msg = document.getElementById('privacyStatus'); if (state.screen === 'result' && msg) { refreshStoredAnswerActions(); msg.textContent = '저장된 답변을 삭제했습니다. 현재 화면의 답변은 저장하지 않습니다.'; } else { renderIntro(); } return; }
    if (action === 'resume') {
      state.answers = storeLoad() || {};
      saveEnabled = Boolean(state.answers.region);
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
      renderStep(state.step, v);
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
      renderStep(state.step, v);
    }
  }

  view.addEventListener('change', function (e) {
    if (e.target.id !== 'saveAnswers') return;
    saveEnabled = e.target.checked;
    if (saveEnabled) storeSave(state.answers); else storeClear();
    refreshStoredAnswerActions();
    e.target.checked = saveEnabled;
    document.getElementById('privacyStatus').textContent = saveEnabled ? '이 기기에 7일간 저장했습니다.' : '답변을 저장하지 않습니다. 저장했던 답변도 삭제했습니다.';
  });

  /* ---------- 시작 ---------- */
  // 동의 없이 저장하던 구버전 답변을 삭제합니다.
  try { localStorage.removeItem('gov-support-answers-v1'); } catch (e) {}
  renderIntro();

  // 오프라인 사용을 위한 서비스 워커 (http/https 환경에서만 등록)
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').then(function (registration) { registration.update().catch(function () {}); }).catch(function () {});
  }
})();
