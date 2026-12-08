/* node test/estimate.test.js */
var assert=require('assert'),E=require('./estimate.js');
var cases=require('../data/test/past_cases.json').cases;
var n=0;function t(name,f){f();n++;console.log('ok -',name)}

t('민감 항목(주민·계좌) → high, 사례 매칭 → 만원 단위 올림',function(){
 var r=E.estimateCompensation({victims:6060000,leaked:'이름, 주소, 휴대전화번호, 계좌번호, 일부 주민등록번호'},cases,{year:2026});
 assert.strictEqual(r.sensitivity,'high');assert.ok(r.max>0);assert.strictEqual(r.max%10000,0);assert.ok(r.basis.length>=1&&r.basis.length<=3);
 assert.ok(r.basis.every(function(c){return c.compensationPerPerson>0}));
});
t('매칭 사례 0건이면 max=null (숫자 생성 금지)',function(){
 var r=E.estimateCompensation({victims:50,leaked:'성명'},[],{year:2026});
 assert.strictEqual(r.max,null);assert.deepStrictEqual(r.basis,[]);
 var r2=E.estimateCompensation({victims:50,leaked:'성명'},[{id:'x',compensationPerPerson:null,sensitivity:'low',year:2024}],{year:2026});
 assert.strictEqual(r2.max,null);
});
t('max는 상위 3건의 최댓값이고, 금액 없는 사례는 제외된다',function(){
 var pc=[{id:'a',year:2025,sensitivity:'low',affected:200000,compensationPerPerson:50000},{id:'b',year:2025,sensitivity:'low',affected:200000,compensationPerPerson:150000},{id:'c',year:2025,sensitivity:'low',affected:null,compensationPerPerson:null},{id:'d',year:2016,sensitivity:'low',affected:300000,compensationPerPerson:900000}];
 var r=E.estimateCompensation({victims:150000,leaked:'성명, 휴대전화번호'},pc,{year:2026});
 assert.ok(r.basis.indexOf(pc[2])<0);assert.ok(r.basis.length<=3);
 assert.strictEqual(r.max,Math.max.apply(null,r.basis.map(function(c){return c.compensationPerPerson})));
});
t('민감도 분류',function(){
 assert.strictEqual(E.sensitivityOf('이름, 이메일'),'low');assert.strictEqual(E.sensitivityOf('주소, 생년월일'),'mid');assert.strictEqual(E.sensitivityOf('주민등록번호'),'high');
 assert.strictEqual(E.bucket(50),'s');assert.strictEqual(E.bucket(500000),'m');assert.strictEqual(E.bucket(6060000),'l');assert.strictEqual(E.bucket(0),null);
});
t('LLM 스텁은 호출하지 않는다',function(){assert.strictEqual(E.USE_LLM,false);assert.throws(function(){E.estimateCompensationLLM({},[])})});
t('유출 항목이 미공개면 unknown → 산정 중(null)',function(){var r=E.estimateCompensation({victims:1300000,leaked:'세부 항목 확인 중'},cases,{year:2026});assert.strictEqual(r.max,null);assert.strictEqual(r.sensitivity,'unknown')});
console.log(n+' tests passed');
