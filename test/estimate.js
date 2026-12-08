/* 해킹닥터 테스트 플로우 · 예상 보상액 추정 (v1 규칙 기반, 순수 함수)
   estimateCompensation(incident, pastCases) → { max, basis, confidence }
   - 매칭 사례가 0건이면 max = null (숫자를 만들어내지 않는다)
   - 브라우저(window.HDEstimate)와 Node(module.exports) 양쪽에서 동작 */
(function(root,f){if(typeof module==='object'&&module.exports)module.exports=f();else root.HDEstimate=f()})(this,function(){
 var HIGH=/주민|계좌|신분증|여권|카드번호|비밀번호\(평문|건강|의료|진료/,MID=/주소|생년월일|이력서|학력|CI|DI|본인확인|연계정보|직업|구매/;
 function sensitivityOf(text){
  text=String(text||'');if(!text||(/확인 중|확인 필요|미공개/.test(text)&&!HIGH.test(text)&&!MID.test(text)&&!/이름|성명|전화|이메일|아이디|ID/.test(text)))return 'unknown';
  if(HIGH.test(text))return 'high';if(MID.test(text))return 'mid';return 'low'}
 function sensOfItems(items){return sensitivityOf((items||[]).join(' '))}
 function bucket(n){n=Number(n);if(!(n>0))return null;if(n<100000)return 's';if(n<1000000)return 'm';return 'l'}
 var RANK={low:0,mid:1,high:2};
 function score(inc,c,nowYear){
  var s=0,is=inc.sens,cs=c.sensitivity||sensOfItems(c.leakedItems);
  if(RANK[is]==null)return 0;var d=Math.abs(RANK[is]-RANK[cs]);s+=d===0?3:(d===1?1:0);
  var ib=bucket(inc.affected),cb=bucket(c.affected);
  if(ib&&cb)s+=ib===cb?1.5:0;else s+=0.5;
  if(c.year&&nowYear-c.year<=3)s+=1;
  return s}
 function estimateCompensation(incident,pastCases,opt){
  opt=opt||{};var nowYear=opt.year||new Date().getFullYear();
  var inc={sens:incident.sensitivity||sensitivityOf(incident.leaked||incident.leakedShort||incident.leakedSummary),affected:incident.affected!=null?incident.affected:incident.victims};
  var cs=(pastCases||[]).filter(function(c){return c&&Number(c.compensationPerPerson)>0});
  var scored=cs.map(function(c){return {c:c,s:score(inc,c,nowYear)}}).filter(function(x){return x.s>=3}).sort(function(a,b){return b.s-a.s||(b.c.year||0)-(a.c.year||0)});
  var top=scored.slice(0,3).map(function(x){return x.c});
  if(!top.length)return {max:null,basis:[],confidence:'low',sensitivity:inc.sens};
  var max=Math.max.apply(null,top.map(function(c){return Number(c.compensationPerPerson)}));
  max=Math.ceil(max/10000)*10000;
  var same=top.filter(function(c){return (c.sensitivity||sensOfItems(c.leakedItems))===inc.sens}).length;
  var sameScale=top.filter(function(c){return bucket(c.affected)&&bucket(c.affected)===bucket(inc.affected)}).length;
  var conf=(same>=2&&sameScale>=1)?'high':(same>=1?'mid':'low');
  return {max:max,basis:top,confidence:conf,sensitivity:inc.sens}}
 /* LLM 전환용 스텁 — 지금은 호출하지 않는다. 같은 시그니처를 유지한다. */
 function estimateCompensationLLM(incident,pastCases){throw new Error('estimateCompensationLLM: 아직 연결하지 않았어요 (USE_LLM=false)')}
 var USE_LLM=false;
 function estimate(incident,pastCases,opt){return USE_LLM?estimateCompensationLLM(incident,pastCases):estimateCompensation(incident,pastCases,opt)}
 function manwon(n){if(!(n>0))return null;return Math.ceil(n/10000)+'만원'}
 return {estimateCompensation:estimateCompensation,estimateCompensationLLM:estimateCompensationLLM,estimate:estimate,sensitivityOf:sensitivityOf,bucket:bucket,manwon:manwon,USE_LLM:USE_LLM};
});
