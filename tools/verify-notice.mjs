import { detailMetadata } from './notice-data.mjs';
import { setTimeout as sleep } from 'node:timers/promises';

const hosts = { bizinfo: 'www.bizinfo.go.kr', kstartup: 'www.k-startup.go.kr', sbiz24: 'www.sbiz24.kr' };
const entities = { amp:'&', quot:'"', apos:"'", nbsp:' ', lt:'<', gt:'>' };
export const normTitle = s => String(s ?? '').replace(/<[^>]+>/g, ' ').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, code) => {
  if (code[0] !== '#') return entities[code] ?? all;
  const n = code[1].toLowerCase() === 'x' ? Number.parseInt(code.slice(2),16) : Number(code.slice(1));
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : all;
}).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

export function noticeId(source, value) {
  try {
    const u = new URL(value);
    if (u.origin !== 'https://' + hosts[source] || u.username || u.password) return '';
    if (source === 'kstartup' && /^\/web\/contents\/bizpbanc-(ongoing|deadline)\.do$/.test(u.pathname))
      return u.searchParams.getAll('pbancSn').length === 1 && /^\d+$/.test(u.searchParams.get('pbancSn')) ? u.searchParams.get('pbancSn') : '';
    if (source === 'bizinfo' && ['/sii/siia/selectSIIA200Detail.do','/web/lay1/bbs/S1T122C128/AS/74/view.do'].includes(u.pathname))
      return u.searchParams.getAll('pblancId').length === 1 && /^PBLN_\d+$/.test(u.searchParams.get('pblancId')) ? u.searchParams.get('pblancId') : '';
    return source === 'sbiz24' && u.pathname === '/' ? (u.hash.match(/^#\/(?:pbanc|lcgPbanc)\/(\d+)$/)?.[1] || '') : '';
  } catch { return ''; }
}

const matches = (wanted, got) => Boolean(normTitle(wanted)) && normTitle(wanted) === normTitle(got);
const titleTags = (html, tag) => [...html.matchAll(new RegExp('<'+tag+'\\b[^>]*>([\\s\\S]*?)<\\/'+tag+'>','gi'))].map(m => m[1]);

async function read(url, init, request) {
  const response = await request(url, { ...init, redirect: 'manual', signal: AbortSignal.timeout(7000) });
  if (!response.ok) return null;
  return response;
}

export async function verifyDetail(source, row, request = fetch) {
  const id = noticeId(source, row.url);
  if (!id) return null;
  try {
    if (source === 'sbiz24') {
      const init = { method:'POST', headers:{'Content-Type':'application/json','Origin-Method':'GET'}, body:'{}' };
      const result = await read('https://www.sbiz24.kr/api/pbanc/' + id, init, request);
      const data = await result?.json();
      const detail = data?.data?.default;
      if (data?.result !== true || String(detail?.pbancSn) !== id || !matches(row.title, detail?.pbancNm)) return null;
      // The official detail view sends local-government notices to a distinct page.
      const route = detail.bizMngSeCd === '02' ? 'lcgPbanc' : detail.bizMngSeCd === '01' ? 'pbanc' : '';
      if (!route) return null;
      return { url:'https://www.sbiz24.kr/#/' + route + '/' + id, ...detailMetadata(source,detail) };
    }
    const candidates = [row.url];
    if (source === 'kstartup') {
      const u = new URL(row.url);
      u.pathname = u.pathname.includes('ongoing') ? '/web/contents/bizpbanc-deadline.do' : '/web/contents/bizpbanc-ongoing.do';
      if (!u.searchParams.has('schM')) u.searchParams.set('schM','view');
      candidates.push(u.href);
    }
    if (source === 'bizinfo') {
      const u = new URL(row.url);
      u.pathname = u.pathname.includes('selectSIIA') ? '/web/lay1/bbs/S1T122C128/AS/74/view.do' : '/sii/siia/selectSIIA200Detail.do';
      candidates.push(u.href);
    }
    for (const url of candidates) {
      try {
        const response = await read(url, {}, request);
        const content = await response?.text();
        if (content && (source === 'kstartup' ? titleTags(content,'h3') : titleTags(content,'h2')).some(t => matches(row.title,t))) return { url, ...detailMetadata(source,content) };
      } catch { /* Try the alternate official detail page. */ }
    }
  } catch { /* Never send users to an unverified notice. */ }
  return null;
}

export async function verifyNotice(source, row, request=fetch) { return (await verifyDetail(source,row,request))?.url || null; }

const keyFor = (source, row) => [noticeId(source,row.url),normTitle(row.title),row.start,row.end].join('|');
const recent = (iso, now) => {
  const age = now - Date.parse(iso);
  return age >= 0 && age <= 60 * 60 * 1000;
};

export async function verifyBatch(source, rows, old, { request=fetch, now=Date.now(), wait=750 } = {}) {
  const known = new Map(old.filter(row => row.metadataVersion === 2 && recent(row.verifiedAt, now) && noticeId(source,row.url)).map(row => [keyFor(source,row),row]));
  const output = new Array(rows.length);
  let next = 0;
  async function worker() {
    while (next < rows.length) {
      const i = next++;
      const row = rows[i];
      const cached = known.get(keyFor(source,row));
      if (cached) { output[i] = {...row, ...cached}; continue; }
      const detail = await verifyDetail(source,row,request);
      if (detail) output[i] = {...row, ...detail, metadataVersion:2, verifiedAt:new Date(now).toISOString()};
      if (wait && next < rows.length) await sleep(wait);
    }
  }
  await Promise.all([worker(),worker(),worker()]);
  return output.filter(Boolean);
}
