/* ==========================================================
 * 매칭 엔진: 입력 정보 → 조건 확인 → 점수 계산 → 정렬
 * 화면과 무관한 순수 로직이라 테스트하기 쉽습니다.
 * ========================================================== */
var MatchEngine = (function () {
  'use strict';

  var YEARS = { none: 0, under1: 0.5, '1-3': 2, '3-7': 5, '7+': 10 };
  var REV = { none: 0, under1: 5000, '1-5': 30000, over5: 60000 };

  var STATUS_LABEL = { pre: '예비창업', run: '운영 중', re: '재창업 준비' };
  var INDUSTRY_LABEL = {
    food: '음식·카페', retail: '소매·온라인 쇼핑', service: '서비스',
    tech: '제조·기술', build: '건설·운송·생산', other: '기타'
  };
  var PURPOSE_LABEL = {
    fund: '정책자금·보증', training: '교육·컨설팅', marketing: '마케팅·판로',
    digital: '디지털 전환', export: '수출', tech: '기술개발', hire: '채용·고용', restart: '재기·채무 정리'
  };
  var TRAIT_LABEL = {
    female: '여성 대표', disabled: '장애인', multicultural: '다문화 가정',
    lowincome: '저소득·취약계층', social: '사회적 가치 실천', closed: '폐업 경험'
  };

  function label(map, key) { return map[key] || key; }

  function instantiate(template, region) {
    var p = {};
    for (var k in template) { if (template.hasOwnProperty(k)) p[k] = template[k]; }
    p.id = template.id + '-' + region;
    p.name = region + ' ' + template.name;
    p.org = region + ' 소관 부서 (지자체)';
    p.regions = [region];
    return p;
  }

  function hasAny(list, wanted) {
    for (var i = 0; i < wanted.length; i++) { if (list.indexOf(wanted[i]) >= 0) return true; }
    return false;
  }

  function todayStr() {
    var d = new Date();
    var m = ('0' + (d.getMonth() + 1)).slice(-2);
    var day = ('0' + d.getDate()).slice(-2);
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function evaluate(p, a) {
    // 0) 공고 원문을 확인하지 못했거나 마감일이 지난 사업은 결과에서 제외
    if (p.verified === false) return null;
    if (p.deadline && p.deadline < todayStr()) return null;

    // 1) 필수 조건 (하나라도 어긋나면 제외)
    if (p.status.indexOf(a.status) < 0) return null;
    if (p.regions.indexOf('전국') < 0 && p.regions.indexOf(a.region) < 0) return null;
    if (p.sigungu) {
      var sg = a.sigungu || '';
      var sgOk = sg && (sg.indexOf(p.sigungu) >= 0 || p.sigungu.indexOf(sg) >= 0);
      if (!sgOk) return null;
    }
    if (p.industries.indexOf('전체') < 0 && p.industries.indexOf(a.industry) < 0) return null;
    if (p.age === 'youth' && a.age !== 'youth') return null;
    if (p.age === 'over40' && a.age === 'youth') return null;
    if (p.maxYears != null && YEARS[a.years] > p.maxYears) return null;
    if (p.requireTraits && !hasAny(a.traits, p.requireTraits)) return null;

    var purposeHit = p.purposes.filter(function (x) { return a.purposes.indexOf(x) >= 0; });
    if (purposeHit.length === 0) return null;

    // 2) 점수 계산
    var score = 30;
    var reasons = [];
    var checks = [];

    reasons.push('사업 상태(' + label(STATUS_LABEL, a.status) + ')가 지원 대상과 맞아요');

    if (p.sigungu) {
      score += 10;
      reasons.push('사업장 시·군·구(' + p.sigungu + ')가 대상 지역이에요');
    }
    if (p.level === 'local') {
      score += 10;
      reasons.push('사업장 지역(' + a.region + ')이 지원 대상 지역이에요');
    }

    score += Math.min(purposeHit.length, 3) * 15;
    reasons.push('원하시는 도움(' + purposeHit.map(function (x) { return label(PURPOSE_LABEL, x); }).join(', ') + ')과 맞아요');

    if (p.requireTraits) {
      score += 15;
      var matchedTraits = p.requireTraits.filter(function (t) { return a.traits.indexOf(t) >= 0; });
      reasons.push('해당 특성(' + matchedTraits.map(function (t) { return label(TRAIT_LABEL, t); }).join(', ') + ')에 맞는 사업이에요');
    }

    if (p.age === 'youth') {
      score += 10;
      reasons.push('청년(만 39세 이하) 대상 사업이에요');
    }
    if (p.age === 'over40') {
      reasons.push('40세 이상 대표자에게 해당하는 사업이에요');
    }

    if (p.industries.indexOf('전체') < 0) {
      score += 5;
      reasons.push('업종(' + label(INDUSTRY_LABEL, a.industry) + ')이 대상 업종이에요');
    }

    if (p.status.length === 1) score += 5;

    if (a.traits.indexOf('closed') >= 0 && p.status.indexOf('re') >= 0) {
      score += 5;
    }

    // 3) 확인이 필요한 조건 (제외하지 않고 안내만 함)
    if (p.maxRevenue != null && REV[a.revenue] > p.maxRevenue) {
      score -= 20;
      checks.push('매출 규모가 기준을 넘을 수 있어요. 공고의 매출 기준을 꼭 확인하세요.');
    }
    if (p.smallBiz && a.employees === '10+') {
      checks.push('상시 근로자가 10명 이상이면 업종별 소상공인 기준이 달라질 수 있어요.');
    }

    score = Math.max(0, Math.min(100, score));
    var grade = score >= 85 ? 'high' : (score >= 65 ? 'mid' : 'low');
    var gradeLabel = grade === 'high' ? '매우 적합' : (grade === 'mid' ? '적합' : '참고용');

    return {
      id: p.id,
      name: p.name,
      org: p.org,
      level: p.level,
      summary: p.summary,
      benefit: p.benefit,
      docs: p.docs || [],
      url: p.url,
      score: score,
      grade: grade,
      gradeLabel: gradeLabel,
      reasons: reasons,
      checks: checks,
      notice: p.notice || '',
      deadline: p.deadline || ''
    };
  }

  /** 전체 매칭 실행. 점수 높은 순으로 정렬된 배열을 반환합니다. */
  function run(answers, programs, localTemplates) {
    var a = {
      region: answers.region,
      sigungu: answers.sigungu || '',
      status: answers.status,
      industry: answers.industry,
      years: answers.years,
      revenue: answers.revenue,
      employees: answers.employees,
      age: answers.age,
      traits: answers.traits || [],
      purposes: answers.purposes || []
    };

    var list = programs.slice();
    if (a.region) {
      localTemplates.forEach(function (t) { list.push(instantiate(t, a.region)); });
    }

    var out = [];
    list.forEach(function (p) {
      var r = evaluate(p, a);
      if (r) out.push(r);
    });

    out.sort(function (x, y) { return y.score - x.score; });
    return out;
  }

  return {
    run: run,
    labels: { status: STATUS_LABEL, industry: INDUSTRY_LABEL, purpose: PURPOSE_LABEL, trait: TRAIT_LABEL }
  };
})();
