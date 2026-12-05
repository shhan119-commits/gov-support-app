import { mkdir, rename, writeFile } from 'node:fs/promises';

const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
const text = value => typeof value === 'string' ? value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : '';
const date = value => text(value).match(/\b(\d{4})[-.]?(\d{2})[-.]?(\d{2})(?=\D|$)/)?.slice(1).join('-') || '';

function officialLink(value, domain) {
  try {
    const url = new URL(value, 'https://www.' + domain);
    if (value && url.protocol === 'https:' &&
        (url.hostname === domain || url.hostname.endsWith('.' + domain))) return url.href;
  } catch {}
  return '';
}

async function getJson(endpoint, params) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams(params);
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(30000), redirect: 'error' });
    if (!response.ok) throw new Error();
    return await response.json();
  } catch {
    throw new Error('기관 API의 JSON 응답을 읽을 수 없습니다.');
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
      region: text(row.hashTags),
      target: text(row.trgetNm),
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
    start: date(row.pbanc_rcpt_bgng_dt),
    end: date(row.pbanc_rcpt_end_dt),
    url: officialLink(row.detl_pg_url, 'k-startup.go.kr')
  }));
}

const sources = [
  ['bizinfo', process.env.BIZINFO_API_KEY, bizinfo],
  ['kstartup', process.env.KSTARTUP_API_KEY, kstartup]
].filter(([, key]) => key?.trim());
if (!sources.length) throw new Error('등록된 기관 API 키가 없습니다.');

const outcomes = await Promise.allSettled(sources.map(async ([name, key, load]) => {
  const rows = await load(key.trim());
  const items = rows.filter(row => row.title && row.url && row.start && row.start <= today && row.end >= today);
  const file = 'data/' + name + '.json';
  await mkdir('data', { recursive: true });
  await writeFile(file + '.tmp', JSON.stringify({ updatedAt: new Date().toISOString(), items }) + '\n');
  await rename(file + '.tmp', file);
  console.log(name + ': ' + items.length + '건');
}));
outcomes.forEach((outcome, index) => {
  if (outcome.status === 'rejected') console.error(sources[index][0] + ': ' + outcome.reason.message);
});
if (outcomes.every(outcome => outcome.status === 'rejected')) process.exitCode = 1;
