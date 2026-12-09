import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { rules } from './notice-data.mjs';
const source=await readFile('js/announcements.js','utf8');
const now=Date.now();
const answers={region:'경상남도',sigungu:'김해시',status:'run',industry:'service',years:'1-3',revenue:'under1',employees:'1-4',age:'middle',traits:['none'],purposes:['training']};
const item={title:'[경남] 경영 교육',category:'교육',target:'소상공인',region:'경남',start:'2020-01-01',end:'2099-12-31',verifiedAt:new Date(now-4*3600000).toISOString(),url:'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_123'};
function harness(request){
  const el=tag=>({tag,textContent:'',children:[],listeners:{},appendChild(child){this.children.push(child);},replaceChildren(){this.children=[];},setAttribute(){},addEventListener(event,fn){this.listeners[event]=fn;}});
  const root=el('section');root.isConnected=true;
  const ctx={URL,Date,AbortSignal,MatchEngine:rules,document:{createElement:el},fetch:request};
  runInNewContext(source,ctx);
  return {root,api:ctx.OfficialAnnouncements,text:()=>root.children.map(e=>e.textContent).join('\n'),cards:()=>root.children.filter(e=>e.tag==='article'),refresh:()=>root.children.find(e=>e.tag==='button')};
}
const payload=(items,age=0)=>Response.json({updatedAt:new Date(now-age).toISOString(),items});
test('입력 완료 후 수집 2시간 초과만으로 결과를 모두 지우지 않음',async()=>{
  const h=harness(async()=>payload([item],4*3600000));await h.api.render(h.root,answers);
  assert.equal(h.cards().length,1);assert.ok(h.text().includes('갱신 지연 (2시간 초과)'));assert.equal(h.refresh().disabled,false);
});
test('전체 통신 실패는 공고 0건과 구분하고 다시 확인 가능',async()=>{
  const h=harness(async()=>{throw Error('network');});await h.api.render(h.root,answers);
  assert.ok(h.text().includes('통신 오류'));assert.ok(!h.text().includes('신청 검토 후보 0건'));assert.ok(!h.text().includes('선택 조건에서 확인된 공고가 없어요'));assert.equal(h.refresh().disabled,false);
});
test('정상 응답의 조건 불일치는 0건으로 안내',async()=>{
  const h=harness(async()=>payload([{...item,region:'충남',title:'[충남] 경영 교육'}]));await h.api.render(h.root,answers);
  assert.equal(h.cards().length,0);assert.ok(h.text().includes('선택 조건에서 확인된 공고가 없어요'));assert.ok(!h.text().includes('통신 오류'));
});
test('기관 일부 실패 시 정상 기관 공고는 계속 표시',async()=>{
  const h=harness(async url=>url.includes('bizinfo')?payload([item]):new Response('',{status:503}));await h.api.render(h.root,answers);
  assert.equal(h.cards().length,1);assert.ok(h.text().includes('확인 실패'));assert.equal(h.refresh().disabled,false);
});
test('24시간 초과 데이터는 접수 중으로 표시하지 않고 지연 안내',async()=>{
  const h=harness(async()=>payload([item],25*3600000));await h.api.render(h.root,answers);
  assert.equal(h.cards().length,0);assert.ok(h.text().includes('최신 데이터를 확인할 수 없어요'));assert.ok(!h.text().includes('신청 검토 후보 0건'));
});
test('비정상 공고 항목 한 건 때문에 전체 결과가 중단되지 않음',async()=>{
  const h=harness(async()=>payload([null,{},item]));await h.api.render(h.root,answers);
  assert.equal(h.cards().length,1);assert.equal(h.refresh().disabled,false);
});
test('연결 실패 뒤 다시 확인하면 정상 결과로 복구',async()=>{
  let failed=true;const h=harness(async()=>{if(failed)throw Error('network');return payload([item]);});
  await h.api.render(h.root,answers);assert.ok(h.text().includes('통신 오류'));
  failed=false;await h.api.render(h.root,answers);assert.equal(h.cards().length,1);assert.ok(!h.text().includes('통신 오류'));
});
