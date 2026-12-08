/* node test/estimate.test.js */
var assert=require('assert'),E=require('./estimate.js');
var cases=require('../data/test/past_cases.json').cases;
var n=0;function t(name,f){f();n++;console.log('ok -',name)}
var Y={year:2026};

t('등급 분류: 일반/중요/고유식별/미공개',function(){
 assert.deepStrictEqual(E.tierOf('성명, 휴대전화번호'),{tier:'T1',generalCount:2});
 assert.strictEqual(E.tierOf('이름, 주소, 생년월일, 이메일').tier,'T1');assert.strictEqual(E.tierOf('이름, 주소, 생년월일, 이메일').generalCount,4);
 assert.strictEqual(E.tierOf('성명, 휴대전화, 학력, 경력').tier,'T2');
 assert.strictEqual(E.tierOf('이름, 주소, 계좌번호, 일부 주민등록번호').tier,'T3');
 assert.strictEqual(E.tierOf('세부 항목 확인 중').tier,'unknown');
 assert.strictEqual(E.tierOf('').tier,'unknown');
});
t('고유식별정보(주민번호) 포함 → T3 사례와 매칭, 만원 단위',function(){
 var r=E.estimateCompensation({victims:6060000,leaked:'이름, 주소, 휴대전화번호, 계좌번호, 일부 주민등록번호'},cases,Y);
 assert.strictEqual(r.tier,'T3');assert.ok(r.max>0);assert.strictEqual(r.max%10000,0);
 assert.ok(r.basis.some(function(c){return c.tier==='T3'}));assert.ok(r.basis.length<=3);
});
t('일반 정보 3개 이상 → 2개 이하 사례보다 같은 묶음 우선',function(){
 var a=E.estimateCompensation({victims:3000000,leaked:'성명, 휴대전화번호, 이메일, 주소, 생년월일'},cases,Y);
 var b=E.estimateCompensation({victims:3000000,leaked:'성명, 휴대전화번호'},cases,Y);
 assert.strictEqual(a.tier,'T1');assert.ok(a.generalCount>=3);assert.ok(b.generalCount<=2);
 assert.ok(a.basis.every(function(c){return c.tier==='T1'}));assert.ok(b.basis.every(function(c){return c.tier==='T1'}));
 assert.ok(a.max>=b.max,'3개 이상 묶음의 최대가 2개 이하보다 작으면 안 됨');
});
t('중요 정보(학력·이력서) → T2 사례 우선',function(){
 var r=E.estimateCompensation({victims:500000,leaked:'성명, 휴대전화번호, 학력, 경력, 이력서'},cases,Y);
 assert.strictEqual(r.tier,'T2');assert.ok(r.basis[0].tier==='T2');assert.ok(r.max>=150000);
});
t('매칭 0건 또는 금액 없는 사례만 있으면 max=null',function(){
 assert.strictEqual(E.estimateCompensation({victims:50,leaked:'성명'},[],Y).max,null);
 assert.strictEqual(E.estimateCompensation({victims:50,leaked:'성명'},[{id:'x',compensationPerPerson:null,tier:'T1',year:2024}],Y).max,null);
 var u=E.estimateCompensation({victims:1300000,leaked:'세부 항목 확인 중'},cases,Y);assert.strictEqual(u.max,null);assert.strictEqual(u.tier,'unknown');
});
t('max/min/typical 은 상위 3건에서 나오고, 조정 전 합의(금액 없음) 사례는 제외',function(){
 var r=E.estimateCompensation({victims:1000000,leaked:'성명, 휴대전화번호, 이메일'},cases,Y);
 assert.ok(r.basis.every(function(c){return c.compensationPerPerson>0}));
 var v=r.basis.map(function(c){return c.compensationPerPerson});
 assert.strictEqual(r.max,Math.ceil(Math.max.apply(null,v)/10000)*10000);assert.ok(r.min<=r.typical&&r.typical<=r.max);
});
t('LLM 스텁은 호출하지 않는다',function(){assert.strictEqual(E.USE_LLM,false);assert.throws(function(){E.estimateCompensationLLM({},[])})});
t('"유출되지 않았다"는 항목은 등급에서 뺀다',function(){
 assert.strictEqual(E.tierOf('가맹점주 이름·휴대전화·주소·이메일·암호화된 계좌번호. 주민등록번호와 카드 결제정보는 유출되지 않았다고 보도됨').tier,'T1');
 assert.strictEqual(E.tierOf('이름·연락처 (비밀번호·카드·계좌 정보는 포함되지 않았다고 회사가 밝힘)').tier,'T1');
 assert.strictEqual(E.tierOf('이름, 일부 주민등록번호(암호화)').tier,'T3');
});
console.log(n+' tests passed');
