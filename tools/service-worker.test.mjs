import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
const source=await readFile('sw.js','utf8');
function worker() {
  const handlers={},deleted=[],network=[];
  const self={location:{origin:'https://test.example'},registration:{scope:'https://test.example/gov-support-app/'},addEventListener:(type,fn)=>handlers[type]=fn,clients:{claim(){}},skipWaiting(){}};
  const caches={keys:async()=>['gov-support-v18','gov-support-v19','other-site-cache'],delete:async k=>deleted.push(k),match:async()=>null,open:async()=>({put:async()=>{},addAll:async()=>{}})};
  runInNewContext(source,{self,caches,URL,Response,fetch:async(...args)=>{network.push(args);return new Response('new');}});
  return {handlers,deleted,network};
}
test('공고·외부 데이터 및 복습 사이트는 캐시 가로채기 제외',()=>{
  const w=worker();
  for(const url of ['https://raw.githubusercontent.com/x/data.json','https://test.example/gov-support-app/data/bizinfo.json','https://test.example/gov-support-app/ai-note/']) {
    let intercepted=false;w.handlers.fetch({request:{method:'GET',url},respondWith(){intercepted=true;}});assert.equal(intercepted,false);
  }
});
test('화면 네트워크 우선 및 다른 사이트 캐시 보존',async()=>{
  const w=worker();let response;
  w.handlers.fetch({request:{method:'GET',url:'https://test.example/gov-support-app/index.html',mode:'navigate'},respondWith(p){response=p;},waitUntil(){}});
  assert.equal(await (await response).text(),'new');assert.equal(w.network.length,1);
  let activation;w.handlers.activate({waitUntil(p){activation=p;}});await activation;
  assert.deepEqual(w.deleted,['gov-support-v18']);
});
