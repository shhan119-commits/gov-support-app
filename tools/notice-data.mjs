import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
export const rules = require('../js/matcher.js');
const entities = { amp:'&', quot:'"', apos:"'", nbsp:' ', lt:'<', gt:'>' };
export const plainText = value => String(value ?? '').replace(/<script\b[\s\S]*?<\/script>/gi,' ').replace(/<style\b[\s\S]*?<\/style>/gi,' ').replace(/<[^>]*>/g,' ').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(all,code) => {
  if (code[0] !== '#') return entities[code.toLowerCase()] ?? all;
  const n=code[1].toLowerCase()==='x'?parseInt(code.slice(2),16):Number(code.slice(1));
  return n>0 && n<=0x10ffff ? String.fromCodePoint(n) : ' ';
}).replace(/\s+/g,' ').trim();
export function parseDate(value) {
  const match=plainText(value).match(/\b(\d{4})[-./]?(\d{2})[-./]?(\d{2})(?=\D|$)/);
  const date=match?.slice(1).join('-') || '';
  return rules.validDate(date) ? date : '';
}
export function parseEndAt(value) {
  const s=plainText(value), day=parseDate(s);
  const m=s.match(/(?:\s|T)(\d{2}):(\d{2})(?::(\d{2}))?(Z|[+-]\d{2}:\d{2})?/);
  if (!day || !m || +m[1]>23 || +m[2]>59 || +(m[3] || 0)>59) return '';
  return day + 'T' + m[1]+':'+m[2]+':'+(m[3]||'00')+(m[4]||'+09:00');
}
export function detailMetadata(source, detail) {
  if (source === 'sbiz24') {
    const start=parseDate(detail.rcptPd?.from), end=parseDate(detail.rcptPd?.to);
    const fields={ target:plainText(detail.rcrtTypeCdNm), category:plainText(detail.sprtBizTypeNm),
      region:plainText([detail.regionNmList || detail.regionNm || ''].flat().map(r=>typeof r==='string'?r:r?.regionNm||'').join(', ')) };
    if (start && end) { fields.start=start; fields.end=end; fields.endAt=parseEndAt(detail.rcptPd.to); }
    fields.closed=detail.delYn === true || ['N','신청불가','마감'].includes(detail.aplyPsbltySe);
    return fields;
  }
  if (source === 'bizinfo') {
    const section=label => {
      for (const m of detail.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)) {
        if (new RegExp('<span[^>]*class=["\']s_title["\'][^>]*>\\s*'+label+'\\s*<\\/span>').test(m[1])) return plainText(m[1]).replace(label,'').trim();
      }
      return '';
    };
    const period=section('신청기간'), dates=period.split(/[~～]/).map(parseDate), target=section('사업개요');
    const out={};
    if (dates.length===2 && dates.every(Boolean)) { out.start=dates[0]; out.end=dates[1]; }
    if (target) out.target=target;
    return out;
  }
  return {};
}
export function publishable(items, now=Date.now()) {
  const seen=new Set();
  return items.filter(item=>{
    const id=rules.noticeId(item.url);
    if (!item.title || !rules.isOpen(item,now) || !rules.recent(item.verifiedAt,now,rules.DAY) || seen.has(id)) return false;
    seen.add(id); return true;
  });
}
