const test=require('node:test'),assert=require('node:assert/strict'),L=require('../js/string-engine');
const run=o=>L.generate({text:'',other:'',pattern:'',replacement:'',capacity:8,...o});
const words=max=>{let a=[''],level=[''];for(let n=1;n<=max;n++){level=level.flatMap(x=>['a','b'].map(c=>x+c));a.push(...level);}return a;};
function ref(s,p,overlap){if(!p.length)return Array.from({length:s.length+1},(_,i)=>i+1);let out=[];for(let i=0;i<=s.length-p.length;){if(s.slice(i,i+p.length)===p){out.push(i+1);i+=overlap?1:p.length;}else i++;}return out;}
function tables(p){let n=[-1],v=[-1];for(let i=1;i<=p.length;i++){let k=i-1;while(k>0&&p.slice(0,k)!==p.slice(i-k,i))k--;n[i]=k;}for(let i=1;i<p.length;i++)v[i]=p[i]===p[n[i]]?v[n[i]]:n[i];if(p.length)v[p.length]=n[p.length];return [n,v];}
test('串：BF 与两种 KMP 穷举全部位置、首个及两种重叠策略',()=>{let cases=0;for(const text of words(4))for(const pattern of words(3))for(const overlap of [true,false])for(const all of [true,false])for(const operation of ['bf','kmp','kmpval']){const t=run({text,pattern,operation,overlap,all}),s=t.result;let expected=ref(text,pattern,overlap);if(!all)expected=expected.slice(0,1);assert.deepEqual(s.out.slice(0,s.vars.count),expected,JSON.stringify({text,pattern,operation,overlap,all}));assert.equal(s.result,expected[0]||0);cases++;}console.log('matching exhaustive:',cases);});
test('串：next/nextval 与独立边界定义穷举对照',()=>{for(const pattern of words(6)){const [n,v]=tables(pattern);for(const operation of ['buildNext','buildNextval']){const s=run({operation,pattern}).result;assert.deepEqual(s.next,n,pattern);if(operation==='buildNextval')assert.deepEqual(s.nextval,v,pattern);}}});
test('串：基本操作的合法范围、容量、零长度及失败保持原串',()=>{let cases=0;for(const text of ['','a','ab','a a!'])for(const other of ['','b','ab'])for(const capacity of [4,8])for(let position=-1;position<=text.length+2;position++)for(let length=-1;length<=text.length+1;length++)for(const operation of ['assign','copy','empty','length','clear','compare','concat','substring','insert','delete']){const t=run({operation,text,other,capacity,position,length}),s=t.result;let value=text,result=1;const valid=position>=1&&position<=text.length+1&&length>=0&&length<=text.length-position+1;
switch(operation){case 'assign':case 'copy':value=other;break;case 'empty':result=Number(!text.length);break;case 'length':result=text.length;break;case 'clear':value='';break;case 'compare':result=text===other?0:text<other?-1:1;break;case 'concat':if(text.length+other.length>capacity)result=0;else value=text+other;break;case 'insert':if(position<1||position>text.length+1||text.length+other.length>capacity)result=0;else value=text.slice(0,position-1)+other+text.slice(position-1);break;case 'substring':if(!valid)result=0;else value=text.slice(position-1,position-1+length);break;case 'delete':if(!valid)result=0;else value=text.slice(0,position-1)+text.slice(position-1+length);}
assert.equal(s.result,result,JSON.stringify({operation,text,other,capacity,position,length}));assert.equal(L.inspect(s),value);cases++;}console.log('basic exhaustive:',cases);});
test('串：替换扫描原串，容量不足整体失败，拒绝空模式',()=>{for(const text of words(4))for(const pattern of words(2))for(const replacement of ['','a','bbb'])for(const capacity of [4,8]){const expected=pattern?text.split(pattern).join(replacement):text;const ok=pattern.length>0&&expected.length<=capacity;const s=run({operation:'replace',text,pattern,replacement,capacity}).result;assert.equal(s.result,Number(ok));assert.equal(L.inspect(s),ok?expected:text);}});
test('串：ASCII、空格标点、特殊分支及快照独立性',()=>{assert.throws(()=>run({text:'中文'}),/ASCII/);assert.throws(()=>run({text:'\n'}),/ASCII/);assert.throws(()=>run({text:'123456789'}),/容量/);for(const operation of Object.keys(L.catalog)){const t=run({operation,text:' a! a! ',pattern:'a! ',other:' ',replacement:'?'});assert.equal(t.steps[0].line,null);assert.equal(t.steps[0].action,'尚未执行代码');for(let i=1;i<t.steps.length;i++){const s=t.steps[i];assert.ok(s.line>=1&&s.line<=t.lesson.source.length);assert.notStrictEqual(s.S.data,t.steps[i-1].S.data);assert.notStrictEqual(s.vars,t.steps[i-1].vars);if(s.comparison)assert.ok(s.comparison.left!==null&&s.comparison.right!==null);if(s.access){assert.ok(s.access.index>=0&&s.access.index<s[s.access.table].length);}const delta=s.vars.pre+s.vars.match-t.steps[i-1].vars.pre-t.steps[i-1].vars.match;assert.equal(delta,s.comparison?1:0);}
const original=JSON.stringify(t.steps[0]);t.result.S.data[0]='Z';assert.equal(JSON.stringify(t.steps[0]),original);}
const t=run({operation:'kmpval',text:'aaaaaaaaab',pattern:'aaaab',capacity:16});assert.ok(t.steps.some(s=>s.event==='fallback'));assert.ok(t.steps.some(s=>s.vars.j===-1));assert.ok(t.steps.some(s=>s.access?.table==='nextval'));
});
const testExtra = test;
testExtra('串：逐句读写、回退、填表与短路比较的中间状态',()=>{
for(const operation of Object.keys(L.catalog))for(const pattern of ['','a','aaaa','ababac']){const t=run({operation,text:'abababab',pattern,other:'xy',replacement:'ZZ'});const saved=JSON.stringify(t.steps);for(let k=1;k<t.steps.length;k++){const a=t.steps[k-1],b=t.steps[k];for(const r of b.reads)assert.ok(r.index>=0&&r.index<a[r.name].length,JSON.stringify({operation,k,r}));if(b.changed==='j'&&b.access){assert.equal(b.vars.j,b.access.value);assert.equal(b.vars.i,a.vars.i);}if(b.event==='fill'){const name=b.changed.startsWith('nextval')?'nextval':'next',idx=b.changed.endsWith('[0]')?0:b.vars.i;assert.notEqual(b[name][idx],null);}if(b.comparison){assert.equal(b.comparison.reads.length,2);assert.equal(b.comparison.left,b.comparison.reads[0].value);assert.equal(b.comparison.right,b.comparison.reads[1].value);}if(b.phase==='匹配'&&a.phase==='匹配'&&operation.startsWith('kmp'))assert.ok(b.vars.i>=a.vars.i);}
assert.equal(JSON.stringify(t.steps),saved);assert.equal(JSON.stringify(run({operation,text:'abababab',pattern,other:'xy',replacement:'ZZ'}).steps),saved);
}
for(let code=32;code<=126;code++){const text=String.fromCharCode(code);const s=run({operation:'kmpval',text,pattern:text}).result;assert.deepEqual(s.out.slice(0,s.vars.count),[1]);}
});

test('串：具名 C 签名、返回文案与局部变量快照保持一致', () => {
  const lessons = Object.values(L.catalog);
  assert.equal(new Set(lessons.map(lesson => lesson.fn)).size, 16);
  for (const lesson of lessons) {
    assert.ok(lesson.source[0].startsWith(lesson.ret + ' ' + lesson.fn + '('));
  }

  const failed = run({operation:'concat', text:'ab', other:'cd', capacity:3});
  assert.equal(failed.result.result, 0);
  assert.equal(failed.result.action, '返回 ERROR');
  assert.equal(failed.lesson.source[failed.result.line - 1].trim(), 'return ERROR;');
  assert.equal(L.inspect(failed.result), 'ab');

  const copied = run({operation:'copy', other:'ab'});
  assert.equal(copied.result.action, '返回 OK');
  assert.equal(copied.lesson.source[copied.result.line - 1].trim(), 'return OK;');
  assert.equal(copied.result.vars.j, null);
  assert.equal(copied.result.vars.a, null);

  const nonempty = run({operation:'empty', text:'a'});
  assert.equal(nonempty.result.result, 0);
  assert.equal(nonempty.result.action, '返回 false');
  const noMatch = run({operation:'kmp', text:'a', pattern:'b'});
  assert.equal(noMatch.result.result, 0);
  assert.equal(noMatch.result.action, '返回 0');
});
