import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { rules } from './notice-data.mjs';
const source=await readFile('js/app.js','utf8');
const key='gov-support-answers-v2';
const answers={region:'부산광역시',sigungu:'영도구',status:'run',industry:'service',years:'7+',revenue:'under1',employees:'0',age:'middle',traits:['social'],purposes:['training']};
function app(seed={}) {
  const stored=new Map(Object.entries(seed));
  const elements={};
  const el=id=>elements[id] ||= {id,innerHTML:'',textContent:'',value:'',checked:false,listeners:{},addEventListener(event,fn){this.listeners[event]=fn;},querySelector(){return null;}};
  const view=el('view');
  const ctx={Date,window:{scrollTo(){}},navigator:{},location:{protocol:'https:'},APP_CONFIG:{KAKAO_CONSULT_URL:'https://open.kakao.com/o/s9UyXaWi'},REGION_LIST:['부산광역시'],MatchEngine:rules,OfficialAnnouncements:{render(){}},document:{getElementById:el},localStorage:{getItem:k=>stored.get(k)||null,setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)}};
  runInNewContext(source,ctx);
  const click=action=>view.listeners.click({target:{closest:selector=>selector==='.opt'?null:{getAttribute:()=>action}}});
  const pick=v=>view.listeners.click({target:{closest:selector=>selector==='.opt'?{getAttribute:()=>v}:null}});
  const change=checked=>{el('saveAnswers').checked=checked;view.listeners.change({target:el('saveAnswers')});};
  function complete(){click('start');for(const [k,v] of Object.entries(answers)){if(k==='sigungu')el('fSigungu').value=v;else if(Array.isArray(v))for(const x of v)pick(x);else pick(v);click('next');}}
  return {stored,view,el,click,pick,change,complete};
}
test('기존 자동 저장 답변 삭제 및 새 결과 기본 비저장',()=>{
  const app1=app({'gov-support-answers-v1':JSON.stringify({...answers,name:'비공개',phone:'01000000000'})});
  assert.equal(app1.stored.size,0);app1.complete();
  assert.ok(app1.view.innerHTML.includes('나에게 맞는 지원사업'));assert.equal(app1.stored.size,0);
});
test('선택 저장 7일 만료·허용 필드만 저장·삭제 후 비저장',()=>{
  const app1=app();app1.complete();app1.change(true);
  const saved=JSON.parse(app1.stored.get(key));
  assert.ok(Math.abs(saved.expiresAt-Date.now()-7*86400000)<1000);
  assert.deepEqual(saved.answers,answers);
  app1.change(false);assert.equal(app1.stored.size,0);
  app1.change(true);app1.click('clear-data');assert.equal(app1.stored.size,0);
  app1.change(true);app1.click('restart');assert.equal(app1.stored.size,0);
});
test('변조·만료 답변은 복구하지 않고 제거',()=>{
  for(const value of ['{broken',JSON.stringify({expiresAt:Date.now()-1,answers}),JSON.stringify({expiresAt:Date.now()+10000,answers:{...answers,region:'<script>'}})]) {
    const app1=app({[key]:value});assert.equal(app1.stored.size,0);assert.ok(!app1.view.innerHTML.includes('지난번 결과 다시 보기'));assert.ok(!app1.view.innerHTML.includes('data-action="clear-data"'));
  }
});
test('저장 답변 복구 시 알 수 없는 개인정보 필드 제거',()=>{
  const app1=app({[key]:JSON.stringify({expiresAt:Date.now()+10000,answers:{...answers,name:'비공개',phone:'연락처'}})});
  assert.ok(app1.view.innerHTML.includes('지난번 결과 다시 보기'));app1.click('resume');
  const saved=JSON.parse(app1.stored.get(key));assert.equal(saved.answers.name,undefined);assert.equal(saved.answers.phone,undefined);
});
test('필수 입력 경고와 시군구 생략 지원',()=>{
  const app1=app();app1.click('start');app1.click('next');assert.ok(app1.el('err').textContent.includes('먼저 하나'));
  app1.pick('부산광역시');app1.click('next');app1.el('fSigungu').value='';app1.click('next');assert.ok(app1.view.innerHTML.includes('지금 사업 상태'));
});

test('시작 화면: 저장된 답변이 있을 때만 삭제 버튼 표시',()=>{
  const empty=app();
  assert.ok(!empty.view.innerHTML.includes('data-action="clear-data"'));
  const saved=app({[key]:JSON.stringify({expiresAt:Date.now()+10000,answers})});
  assert.ok(saved.view.innerHTML.includes('data-action="clear-data"'));
  saved.click('clear-data');
  assert.ok(!saved.view.innerHTML.includes('data-action="clear-data"'));
  assert.equal(saved.stored.size,0);
});
test('결과 화면: 선택 저장 시 삭제 버튼 표시, 해제·삭제 시 제거',()=>{
  const current=app();current.complete();
  const actions=current.el('storedAnswerActions');
  assert.equal(actions.innerHTML,'');
  current.change(true);
  assert.ok(actions.innerHTML.includes('data-action="clear-data"'));
  current.change(false);
  assert.equal(actions.innerHTML,'');
  current.change(true);current.click('clear-data');
  assert.equal(actions.innerHTML,'');
  assert.equal(current.el('saveAnswers').checked,false);
  assert.equal(current.stored.size,0);
});
