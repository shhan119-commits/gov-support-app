import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { rules, parseDate, parseEndAt, detailMetadata, publishable } from './notice-data.mjs';
const require=createRequire(import.meta.url);
const now=Date.parse('2026-12-09T08:00:00Z');
const a={region:'경상남도',sigungu:'김해시',status:'run',industry:'food',years:'1-3',revenue:'under1',employees:'1-4',age:'middle',traits:['none'],purposes:['training']};
const item={title:'[경남] 경영 교육',category:'교육',target:'소상공인',region:'경남',start:'2026-12-01',end:'2026-12-31',verifiedAt:new Date(now).toISOString(),url:'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_123'};
const ctx={URL,Date,AbortSignal,MatchEngine:rules};
runInNewContext(await readFile('js/announcements.js','utf8'),ctx);
const feed=items=>[{name:'기업마당',updatedAt:new Date(now).toISOString(),items}];
const recommend=(items,answers=a)=>ctx.OfficialAnnouncements.recommend(feed(items),answers,now);

test('17개 시도 정식명과 약칭·구명칭',()=>{
  const pairs=[['서울특별시','서울'],['부산광역시','부산'],['대구광역시','대구'],['인천광역시','인천'],['광주광역시','광주'],['대전광역시','대전'],['울산광역시','울산'],['세종특별자치시','세종'],['경기도','경기'],['강원특별자치도','강원'],['충청북도','충북'],['충청남도','충남'],['전북특별자치도','전북'],['전라남도','전남'],['경상북도','경북'],['경상남도','경남'],['제주특별자치도','제주']];
  for(const [full,short] of pairs) {assert.equal(rules.region(full),short); assert.equal(rules.region(short),short);}
  assert.equal(rules.region('전라북도'),'전북'); assert.equal(rules.region('경기도 광주시'),'경기'); assert.equal(rules.region('광주시'),'');
});
test('지역 누락을 전국으로 오인하지 않고 제목 지역을 보완',()=>{
  assert.equal(recommend([{...item,region:'',title:'[경북] 교육'}]).length,0);
  assert.equal(recommend([{...item,region:'',title:'[경남] 교육'}]).length,1);
  assert.ok(recommend([{...item,region:'',title:'경영 교육'}])[0].checks.some(x=>x.includes('대상 지역')));
  assert.equal(recommend([{...item,region:'전국'}]).length,1);
});
test('상세 지역이 다르면 이전 가능 공고도 추천하지 않음',()=>{
  assert.equal(recommend([{...item,region:'경남 김해시'}]).length,1);
  assert.equal(recommend([{...item,region:'경남 김해시'}],{...a,sigungu:'김'}).length,0);
  assert.equal(recommend([{...item,region:'경남 창원시'}]).length,0);
  assert.equal(recommend([{...item,target:'창원시 소재 소상공인, 이전 예정 가능'}]).length,0);
});
test('한국시간 마감일·시각, 미접수·윤년 오류·종료 제외',()=>{
  for(const patch of [{end:'2026-12-08'},{start:'2026-12-10'},{end:'2026-02-30'},{closed:true},{status:'마감'},{endAt:'2026-12-09T16:59:00+09:00'}]) assert.equal(recommend([{...item,...patch}]).length,0);
  assert.equal(recommend([{...item,end:'2026-12-09',endAt:'2026-12-09T18:00:00+09:00'}]).length,1);
  assert.equal(rules.today(Date.parse('2026-12-08T15:01:00Z')),'2026-12-09');
});
test('미검증·24시간 초과·미래 시각 제외',()=>{
  for(const verifiedAt of [null,'invalid','2026-12-08T07:59:00Z','2026-12-09T08:02:00Z']) assert.equal(recommend([{...item,verifiedAt}]).length,0);
});
test('원문 ID 중복 및 다른 공급원의 동일 제목·기간 중복 제거',()=>{
  assert.equal(recommend([item,{...item,title:'같은 ID의 다른 표기 교육'}]).length,1);
  assert.equal(recommend([item,{...item,url:'https://www.k-startup.go.kr/web/contents/bizpbanc-ongoing.do?pbancSn=1'}]).length,1);
  assert.equal(recommend([item,{...item,start:'2026-12-02',url:'https://www.k-startup.go.kr/web/contents/bizpbanc-ongoing.do?pbancSn=2'}]).length,2);
});
test('홈페이지·공격자 호스트·인증정보·중복 ID URL 차단',()=>{
  for(const url of ['https://www.bizinfo.go.kr/','https://www.bizinfo.go.kr.evil.test/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_123','javascript:alert(1)','https://user@www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_123',item.url+'&pblancId=PBLN_456']) assert.equal(recommend([{...item,url}]).length,0);
});
test('사업 상태·업력 및 경계 구간을 중간값 없이 비교',()=>{
  assert.equal(recommend([{...item,target:'예비창업자 전용'}]).length,0);
  assert.equal(recommend([item],{...a,status:'pre',years:'none'}).length,0);
  assert.equal(recommend([{...item,target:'예비창업자 및 소상공인'}],{...a,status:'pre',years:'none'}).length,1);
  assert.equal(recommend([{...item,years:'3년미만'}],{...a,years:'3-7'}).length,0);
  assert.equal(recommend([{...item,target:'업력 3년 이내 소상공인'}],{...a,years:'7+'}).length,0);
  assert.ok(recommend([{...item,target:'업력 3년 이내 소상공인'}],{...a,years:'3-7'})[0].checks.some(x=>x.includes('업력 경계')));
  assert.equal(recommend([{...item,target:'예비창업자 신청 불가. 소상공인 대상'}],{...a,status:'pre',years:'none'}).length,0);
});
test('명시된 나이·특성·업종·매출·근로자 조건',()=>{
  for(const target of ['만 39세 이하 소상공인','여성기업 전용','장애인 대상','제조업 전용','연매출 1억원 미만 소상공인','근로자 5명 미만 소상공인']) {
    const answers={...a,revenue:'over5',employees:'10+'};
    assert.equal(recommend([{...item,target}],answers).length,0,target);
  }
  assert.equal(recommend([{...item,target:'39세 이하 청년 및 중장년 소상공인'}]).length,1);
});
test('상세 API의 변경 마감과 시각·자격을 반영하며 종료 공고 제외',()=>{
  const d=detailMetadata('sbiz24',{rcptPd:{from:'2026-12-01 09:00',to:'2026-12-09 16:00'},rcrtTypeCdNm:'소상공인',aplyPsbltySe:'Y'});
  assert.equal(d.end,'2026-12-09'); assert.equal(d.endAt,'2026-12-09T16:00:00+09:00');
  assert.equal(publishable([{...item,...d}],now).length,0);
  assert.equal(parseDate('2026-02-30'),''); assert.equal(parseEndAt('2026-12-09 25:00'),'');
});
test('API 통신 실패·오래된 갱신·부분 실패를 구분',async()=>{
  const request=async url=>url.includes('sbiz24')?Response.json({updatedAt:new Date(now).toISOString(),items:[item]}):url.includes('bizinfo')?Response.json({updatedAt:'2026-12-08T00:00:00Z',items:[item]}):new Response('',{status:500});
  const feeds=await ctx.OfficialAnnouncements.load(request,now);
  assert.equal(feeds.filter(f=>!f.error).length,1); assert.equal(feeds.filter(f=>f.error).length,2);
});

test('공개 검수: 연령 범위와 다른 선택 조건의 또는를 구분',()=>{
  assert.equal(recommend([{...item,target:'공고일 기준 만 19~39세 대한민국 국적자, 예비 창업자 또는 창업 3년 이내 대표'}]).length,0);
  assert.equal(recommend([{...item,target:'국내 대학생 또는 창업자로서 만 39세 이하인 청년'}]).length,0);
  assert.equal(recommend([{...item,target:'만 19~39세 청년 및 중장년 소상공인'}]).length,1);
});
test('공개 검수: 전국 공급원 태그보다 지역 한정 지원 제목 우선',()=>{
  assert.equal(recommend([{...item,region:'전국',title:'[경기도 중장년 최초 창업 지원] 교육사업'}]).length,0);
  assert.equal(recommend([{...item,region:'전국',title:'[경남 중장년 창업 지원] 교육사업'}]).length,1);
});
test('공개 검수: 위탁기관 전용 모집은 일반 사업자 지원에서 제외',()=>{
  assert.equal(recommend([{...item,target:'위탁기관',title:'스마트제조 역량교육 전문기관 모집'}]).length,0);
});

test('전국 게시 태그와 이전 가능 문구가 있어도 울산 남구는 부산에 추천하지 않음',()=>{
  const broad = {...item, title:'2026년 울산 남구 맞춤형 지원사업(경영 교육)',
    region:'서울,부산,울산,경남,남구', target:'울산광역시 남구 내 소재하거나 해당 지역으로 이전 예정인 소상공인'};
  const youngShop = {...broad, title:'2026년 울산 남구 청년창업점포 지원사업 교육',
    region:'전국', target:'울산 남구에서 창업을 희망하는 소상공인. 타 지역 거주자도 사업자등록 가능'};
  const yeongdo = {...a,region:'부산광역시',sigungu:'영도구'};
  const busanNamgu = {...yeongdo,sigungu:'남구'};
  const ulsanNamgu = {...a,region:'울산광역시',sigungu:'남구'};
  for(const notice of [broad,youngShop]){
    assert.equal(recommend([notice],yeongdo).length,0);
    assert.equal(recommend([notice],busanNamgu).length,0);
    assert.equal(recommend([notice],ulsanNamgu).length,1);
  }
  assert.equal(recommend([{...item,title:'[부산] 영도구 경영 교육',region:'부산'}],yeongdo).length,1);
  assert.equal(recommend([{...item,title:'전국 소상공인 경영 교육',region:'전국'}],yeongdo).length,1);
});
