import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';

import { verifyBatch } from './verify-notice.mjs';

import { rules, plainText as text, parseDate as date, parseEndAt, publishable } from './notice-data.mjs';
const today = rules.today();

function officialLink(value, domain) {
  try {
    const url = new URL(value, 'https://www.' + domain);
    if (value && url.protocol === 'https:' &&
        (url.hostname === domain || url.hostname.endsWith('.' + domain))) return url.href;
  } catch {}
  return '';
}

async function getJson(endpoint, params, options = {}, request = fetch, pause = ms => new Promise(resolve => setTimeout(resolve, ms))) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams(params);
  const retryDelays = [1500, 4500];
  for (let attempt = 0; ; attempt++) {
    let reason, response, cooldown = 0;
    try {
      response = await request(url, { ...options, signal: AbortSignal.timeout(30000), redirect: 'error' });
    } catch {
      reason = '연결 실패 또는 시간 초과';
    }
    if (response?.ok) {
      try {
        return await response.json();
      } catch {
        reason = 'JSON 응답 형식 오류';
      }
    } else if (response) {
      reason = 'HTTP ' + response.status;
      if (![408, 425, 429].includes(response.status) && (response.status < 500 || response.status > 599)) {
        throw new Error('기관 API ' + reason);
      }
      const header = response.headers.get('Retry-After');
      if (header) {
        cooldown = /^\d+$/.test(header) ? Number(header) * 1000 : Math.max(0, Date.parse(header) - Date.now()) || 0;
      }
    }
    if (attempt === retryDelays.length || cooldown > 10000) throw new Error('기관 API ' + reason);
    await pause(Math.max(retryDelays[attempt], cooldown));
  }
}

async function bizinfo(key) {
  const body = await getJson('https://www.bizinfo.go.kr/uss/rss/bizinfoApi.do',
    { crtfcKey: key, dataType: 'json', searchCnt: '0' });
  const rows = Array.isArray(body.jsonArray) ? body.jsonArray :
    body.jsonArray?.item ?? body.channel?.item ?? body.item;
  if (!Array.isArray(rows)) throw new Error('기업마당 응답 형식 확인 필요');
  return rows.map(row => {
    const [start, end] = text(row.reqstBeginEndDe || row.reqstDt).split(/[~～]/).map(date);
    return {
      title: text(row.pblancNm || row.title),
      category: text(row.pldirSportRealmLclasCodeNm || row.lcategory),
      region: text(row.hashtags || row.hashTags || row.areaNm || ''),
      target: text(row.trgetNm),
      issuer: text(row.jrsdInsttNm || row.author),
      operator: text(row.excInsttNm),
      summary: text(row.bsnsSumryCn || row.description),
      start, end,
      url: officialLink(row.pblancUrl || row.link, 'bizinfo.go.kr')
    };
  });
}

async function kstartup(key) {
  const rows = [];
  const endpoint = 'https://apis.data.go.kr/B552735/kisedKstartupService02/getAnnouncementInformation02';
  for (let page = 1; ; page++) {
    const result = await getJson(endpoint, {
      serviceKey: key, page, perPage: 100, returnType: 'json',
      'cond[rcrt_prgs_yn::EQ]': 'Y'
    });
    if (!Array.isArray(result.data) || !Number.isInteger(result.matchCount) || Number(result.page) !== page) {
      throw new Error('K-Startup 응답 형식 확인 필요');
    }
    rows.push(...result.data);
    if (rows.length >= result.matchCount) break;
    if (!result.data.length || page >= 100) throw new Error('K-Startup 페이지 수 확인 필요');
  }
  return rows.filter(row => row.rcrt_prgs_yn !== 'N').map(row => ({
    title: text(row.biz_pbanc_nm),
    category: text(row.supt_biz_clsfc),
    region: text(row.supt_regin),
    target: text(row.aply_trgt_ctnt || row.aply_trgt),
    years: text(row.biz_enyy),
    issuer: text(row.pbanc_ntrp_nm),
    issuerType: text(row.sprv_inst),
    summary: text(row.pbanc_ctnt),
    start: date(row.pbanc_rcpt_bgng_dt),
    end: date(row.pbanc_rcpt_end_dt),
    endAt: parseEndAt(row.pbanc_rcpt_end_dt),
    url: officialLink(row.detl_pg_url, 'k-startup.go.kr')
  }));
}

async function sbiz24() {
  const endpoint = 'https://www.sbiz24.kr/api/pbanc/sbiz24PbancList';
  const rows = new Map();
  const pageSize = 100;
  let total;
  for (let startRow = 0; total === undefined || startRow < total; startRow += pageSize) {
    if (startRow) await new Promise(resolve => setTimeout(resolve, 600));
    const result = await getJson(endpoint, {}, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Origin-Method': 'GET' },
      body: JSON.stringify({
        paging: true, startRow, endRow: startRow + pageSize, sortModel: [],
        search: {
          searchValue: '', rcrtTypeCdNmList: [], rcrtTypeCdNmListDisplay: '',
          regionNmList: [], regionNmListDisplay: '', tpbizCdList: [], tpbizCdListDisplay: '',
          bhis: { from: null, to: null }, wrkr: { from: null, to: null }, sls: { from: null, to: null },
          aplySeYn: 'N', sbrPbancYn: 'N', itrstPbancYn: 'N', departNmList: null,
          searchBox: null, departNmListDisplay: '', ptPbancSortBy: null, pbancNm: null, regionCdList: []
        }
      })
    });
    const page = result.data?.default;
    total ??= Number(page?.total);
    if (result.result !== true || !Array.isArray(page?.list) ||
        !Number.isInteger(total) || total < 0 || total > 5000 ||
        page.list.length < Math.min(pageSize, total - startRow)) {
      throw new Error('소상공인24 목록 응답 또는 페이지 범위 확인 필요');
    }
    for (const row of page.list) {
      const id = String(row.pbancSn ?? '');
      if (!/^\d+$/.test(id)) throw new Error('소상공인24 공고 번호 확인 필요');
      rows.set(id, row);
    }
  }
  if (rows.size !== total) throw new Error('소상공인24 페이지 간 공고 수 불일치');
  return [...rows].filter(([, row]) => !['N', '신청불가', '마감'].includes(row.aplyPsbltySe))
    .map(([id, row]) => ({
      title: text(row.pbancNm),
      category: text(row.hstgNm),
      region: text([row.regionNmList].flat().map(region => typeof region === 'string' ? region : region?.regionNm || '').join(', ')),
      target: text(row.rcrtTypeCdNm),
      issuer: text(row.jrsdInsttNm),
      operator: text(row.excInsttNm),
      start: date(row.rcptPd?.from),
      end: date(row.rcptPd?.to),
      endAt: parseEndAt(row.rcptPd?.to),
      url: 'https://www.sbiz24.kr/#/pbanc/' + id
    }));
}

const sources = [
  ['bizinfo', process.env.BIZINFO_API_KEY, bizinfo],
  ['kstartup', process.env.KSTARTUP_API_KEY, kstartup]
].filter(([, key]) => key?.trim());
sources.push(['sbiz24', '', sbiz24]);

const outcomes = await Promise.allSettled(sources.map(async ([name, key, load]) => {
  const rows = await load(key.trim());
  const candidates = rows.filter(row => row.title && row.url && row.start && row.start <= today && row.end >= today);
  const file = 'data/' + name + '.json';
  let previous = [];
  try {
    const old = JSON.parse(await readFile(file,'utf8'));
    if (Array.isArray(old.items)) previous = old.items;
  } catch {}
  const verified = await verifyBatch(name, candidates, previous);
  const items = publishable(verified);
  if (candidates.length && !verified.length) throw new Error('후보 공고 전체 원문 확인 실패. 이전 데이터 유지');
  console.log(name + ': 원문 확인 ' + items.length + '/' + candidates.length + '건');
  await mkdir('data', { recursive: true });
  await writeFile(file + '.tmp', JSON.stringify({ schemaVersion:2, updatedAt: new Date().toISOString(), items }) + '\n');
  await rename(file + '.tmp', file);
  console.log(name + ': ' + items.length + '건');
}));
outcomes.forEach((outcome, index) => {
  if (outcome.status === 'rejected') console.error(sources[index][0] + ': ' + outcome.reason.message);
});
if (outcomes.some(outcome => outcome.status === 'rejected')) process.exitCode = 1;
