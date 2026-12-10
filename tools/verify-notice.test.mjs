import assert from 'node:assert/strict';
import { test } from 'node:test';
import { verifyNotice, verifyBatch, noticeId } from './verify-notice.mjs';
const b={title:'부산 창업 지원 & 모집',url:'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_123'};
const k={title:'창업 교육',url:'https://www.k-startup.go.kr/web/contents/bizpbanc-ongoing.do?schM=view&pbancSn=179957'};
const s={title:'디지털 교육 소상공인 모집',url:'https://www.sbiz24.kr/#/pbanc/593'};
test('company portal accepts matching detail title',async()=>{
  assert.equal(await verifyNotice('bizinfo',b,async()=>new Response('<h2>부산 창업 지원 &amp; 모집</h2>')),b.url);
});
test('different title, lists, and HTML errors fail closed',async()=>{
  for(const content of ['<h2>다른 모집 공고</h2>','<h2>지원사업 공고</h2>','<title>접근 오류</title>']){
    assert.equal(await verifyNotice('bizinfo',b,async()=>new Response(content)),null);
  }
  assert.equal(await verifyNotice('bizinfo',b,async()=>new Response('',{status:503})),null);
});
test('untrusted host, missing ID, and repeated ID rejected',()=>{
  for(const url of ['https://www.bizinfo.go.kr.evil.test/a', 'https://www.bizinfo.go.kr/',b.url+'&pblancId=PBLN_456']){
    assert.equal(noticeId('bizinfo',url),'');
  }
});
test('K-Startup requires a matching detail heading; official alternate is allowed',async()=>{
  const v=await verifyNotice('kstartup',k,async url=>new Response(url.includes('deadline')?'<h3>창업 교육</h3>':'<h3>다른 공고</h3>'));
  assert.ok(v.includes('deadline.do'));
  assert.equal(await verifyNotice('kstartup',k,async()=>new Response('<h3>다른 공고</h3>')),null);
});
test('Sbiz24 matches both identifier and title, selects institution route',async()=>{
  const make=(id,type,title=s.title)=>async()=>Response.json({result:true,data:{default:{pbancSn:id,pbancNm:title,bizMngSeCd:type}}});
  assert.equal(await verifyNotice('sbiz24',s,make(593,'02')),s.url.replace('pbanc','lcgPbanc'));
  assert.equal(await verifyNotice('sbiz24',s,make(593,'01')),s.url);
  assert.equal(await verifyNotice('sbiz24',s,make(699,'01')),null);
  assert.equal(await verifyNotice('sbiz24',s,make(593,'01','다른 공고')),null);
});
test('expired or changed metadata cannot reuse verification',async()=>{
  const now=Date.parse('2026-12-05T12:00:00Z');
  const old=[{...b,start:'2026-12-01',end:'2026-12-10',verifiedAt:'2026-12-05T11:00:00Z',metadataVersion:2}];
  let attempts=0;
  const request=async()=>{ attempts++; return new Response('<h2>목록</h2>'); };
  assert.equal((await verifyBatch('bizinfo',old,old,{request,now,wait:0})).length,1);
  assert.equal(attempts,0);
  assert.equal((await verifyBatch('bizinfo',[{...old[0],end:'2026-12-11'}],old,{request,now,wait:0})).length,0);
  assert.ok(attempts>0);
  assert.equal((await verifyBatch('bizinfo',old,old,{request,now:now+86400000,wait:0})).length,0);
});
test('result screen renders only verified detail links from every source',async()=>{
  const {readFile}=await import('node:fs/promises');
  const {runInNewContext}=await import('node:vm');
  const now=new Date().toISOString();
  const seed={target:'예비창업자 및 소상공인',region:'부산',category:'교육',start:'2000-01-01',end:'2099-01-01',verifiedAt:now};
  const rows={bizinfo:[b],kstartup:[k],sbiz24:[{...s,url:s.url.replace('pbanc','lcgPbanc')}]};
  for(const id of Object.keys(rows)){
    rows[id] = [{...seed,...rows[id][0]},
      {...seed,...rows[id][0],title:'미검증 공고',verifiedAt:undefined},
      {...seed,...rows[id][0],title:'기한 지난 공고',end:'2000-01-01'},
      {...seed,...rows[id][0],title:'기관 홈',url:'https://www.sbiz24.kr/'}];
  }
  const el=(tag)=>({tag,children:[],appendChild(x){this.children.push(x);},replaceChildren(){this.children=[];},setAttribute(){},addEventListener(){}});
  const root=el('main'); root.isConnected=true;
  const ctx={URL,Date,AbortSignal,document:{createElement:el},MatchEngine:(await import('node:module')).createRequire(import.meta.url)('../js/matcher.js'),
    fetch:async url=>Response.json({updatedAt:now,items:rows[url.split('/').at(-1).split('.')[0]]})};
  runInNewContext(await readFile('js/announcements.js','utf8'),ctx);
  await ctx.OfficialAnnouncements.render(root,{region:'부산광역시',status:'run',purposes:['training']});
  const rendered=root.children.filter(x=>x.tag==='article').map(x=>x.children.find(e=>e.tag==='a').href).sort();
  assert.deepEqual(rendered,[rows.bizinfo[0].url,rows.kstartup[0].url].sort());

  await ctx.OfficialAnnouncements.render(root,{region:'부산광역시',status:'run',purposes:['training','digital']});
  const combined=root.children.filter(x=>x.tag==='article').map(x=>x.children.find(e=>e.tag==='a').href).sort();
  assert.deepEqual(combined,Object.values(rows).map(x=>x[0].url).sort());
});
