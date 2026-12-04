(function(g,f){if(typeof module==='object'){const R=require('./sort-runtime');require('./sort-internal');require('./sort-external');module.exports=f(R);}else g.SortEngine=f(g.SortRuntime);})(globalThis,function(R){
'use strict';const copy=R.copy;
const rows=[['insertion','直接插入','Insertion',1,'插入'],['binary','折半插入','BinaryInsertion',1,'插入'],['shell','希尔','Shell',0,'插入'],['bubble','冒泡','Bubble',1,'交换'],['early','提前结束冒泡','Bubble',1,'交换'],['quick','快速 · 末元 Lomuto','Quick',0,'交换'],['three','三路快速','Quick3',0,'交换'],['selection','简单选择','Selection',0,'选择'],['heap','堆排序','Heap',0,'选择'],['merge','递归归并','MergeTop',1,'归并'],['bottom','迭代归并','MergeBottom',1,'归并'],['segments','两个有序段归并','Merge',1,'归并'],['counting','稳定计数','Counting',1,'分配'],['radix','LSD 十进制基数','Radix',1,'分配'],['bucket','桶 · 桶内直接插入','Bucket',1,'分配'],['runs','初始归并段','Runs',1,'外部'],['two','外部二路归并','External',1,'外部'],['multi','外部多路归并','External',1,'外部'],['loser','外部败者树','External',1,'外部'],['replacement','置换—选择','Replacement',1,'外部']];
const catalog=Object.fromEntries(rows.map(([id,title,fn,stable,group])=>[id,{id,title,fn,stable:!!stable,group}]));
R.compile();
function parse(values,start=0){let a=Array.isArray(values)?copy(values):String(values??'').trim().split(/[\s,，]+/).filter(Boolean).map((v,i)=>{let m=v.match(/^(-?\d+)([A-Za-z][A-Za-z0-9_]*)?$/);if(!m)throw Error('输入整数或带身份记录，如3A,1B,3C');return {key:Number(m[1]),id:m[2]||'R'+(i+start+1),order:i+start};});if(a.length>32)throw Error('演示最多32条记录');a=a.map((r,i)=>typeof r==='number'?{key:r,id:'R'+(i+start+1),order:i+start}:r);for(let r of a)if(!Number.isInteger(r.key)||r.key< -2147483648||r.key>2147483647||typeof r.id!=='string'||!Number.isInteger(r.order))throw Error('关键字须为int32，记录需要身份及原次序');if(new Set(a.map(r=>r.id)).size!==a.length||new Set(a.map(r=>r.order)).size!==a.length)throw Error('身份与原次序必须唯一');return a;}
const number=(x,lo,hi,label)=>{if(!Number.isInteger(x)||x<lo||x>hi)throw Error(label+'须为'+lo+'..'+hi+'整数');return x;};
function generate(o={}){let operation=o.operation||'insertion',lesson=catalog[operation];if(!lesson)throw Error('未知排序算法');let input=o.values??'3A,1B,3C,2D',given=[];
if(typeof input==='string'&&input.includes('|')){let offset=0;given=input.split('|').map(t=>{let a=parse(t,offset);offset+=a.length;return a;});input=given.flat();}
let A=parse(input),n=A.length,dir=o.dir??1;if(![1,-1].includes(dir))throw Error('排序方向须为1或-1');let memory=number(o.memory??4,1,32,'内存记录容量'),block=number(o.block??1,1,8,'块记录数'),ways=operation==='two'?2:number(o.ways??3,2,8,'归并路数'),bucketCount=number(o.buckets??4,1,16,'桶数');
if(['two','multi','loser'].includes(operation)&&memory<(ways+1)*block)throw Error('归并要求内存容量≥(路数+1)×块大小，用于输入及输出缓冲');
if(operation==='replacement'&&memory<2*block+1)throw Error('置换选择需要2块输入/输出缓冲及至少1个工作槽，即M≥2B+1');
if(given.length&&!['two','multi','loser'].includes(operation))throw Error('|仅用于外部归并输入有序段');
let gaps=o.gaps?String(o.gaps).split(/[,\s]+/).map(Number):[];if(!gaps.length){for(let g=Math.floor(n/2);g>=1;g=Math.floor(g/2))gaps.push(g);if(!gaps.length)gaps=[1];}if(operation==='shell'&&(gaps.at(-1)!==1||gaps.some((g,i)=>!Number.isInteger(g)||g<1||g>32||i&&g>=gaps[i-1])))throw Error('增量须为1..32严格递减整数，末项1');
let min=n?Math.min(...A.map(r=>r.key)):0,max=n?Math.max(...A.map(r=>r.key)):0;if(operation==='counting'&&max-min+1>256)throw Error('计数排序值域超过256，拒绝分配；请缩小值域');
let split=operation==='segments'?number(o.split??Math.floor(n/2),0,n,'右段起点下标'):Math.floor(n/2);if(operation==='segments')for(let part of [A.slice(0,split),A.slice(split)])if(part.some((r,i)=>i&&dir*(part[i-1].key<r.key?-1:part[i-1].key>r.key?1:0)>0))throw Error('两个段必须各自按当前方向有序');
for(let a of given)if(a.some((r,i)=>i&&dir*(a[i-1].key<r.key?-1:a[i-1].key>r.key?1:0)>0))throw Error('输入归并段必须各自有序');
const matrix=()=>Array.from({length:32},()=>Array(32).fill(null));let s={A:copy(A),B:Array(32).fill(null),R:matrix(),S:matrix(),H:Array(32).fill(null),Lens:Array(32).fill(0),NextLens:Array(32).fill(0),Pos:Array(32).fill(0),Flag:Array(32).fill(0),W:Array(64).fill(-1),Loser:Array(64).fill(-1),C:Array(256).fill(0),gaps,ng:gaps.length,n,dir,memory,poolSize:memory-2*block,block,ways,bucketCount,nr:given.length,minValue:0,maxValue:0,range:1,phase:1,comparisons:0,preComparisons:0,mainWrites:0,auxWrites:0,swaps:0,maxDepth:0,depth:0,diskReads:0,diskWrites:0,rounds:0,ok:1,failAt:number(o.failAt??0,0,1,'模拟辅助区申请失败'),attempts:0,region:null};given.forEach((a,i)=>{s.R[i]=a.concat(Array(32-a.length).fill(null));s.Lens[i]=a.length;});
let fn='Run'+operation;if(!R.functions[fn]){let args={insertion:'0,n-1,1',bubble:'0',early:'1',quick:'0,n-1',three:'0,n-1',merge:'0,n-1',segments:'0,split-1,n-1',two:'0',multi:'0',loser:'1'}[operation]||'';let alloc=['merge','bottom','segments','counting','radix','bucket','runs','two','multi','loser','replacement'].includes(operation);R.define(fn,'int','','',`${alloc?'if (Alloc() == 0) {\nreturn -1;\n}\n':''}${lesson.fn}(${args});\nreturn 0;`);R.compile();}s.split=split;
let t=R.run(s,fn,[],o.trace!==false),out=['runs','replacement'].includes(operation)?t.result.R.slice(0,t.result.nr).flatMap((a,i)=>a.slice(0,t.result.Lens[i])):t.result.A;let validation=validate(A,out,dir);if(['runs','replacement'].includes(operation)){validation.sorted=t.result.R.slice(0,t.result.nr).every((a,i)=>validate(a.slice(0,t.result.Lens[i]),a.slice(0,t.result.Lens[i]),dir).sorted);validation.scope='各归并段独立有序；尚未全局归并';}
return {...t,operation,lesson,input:A,validation};}
function validate(input,out,dir){let by=new Map(input.map(r=>[r.id,r]));let intact=out.length===input.length&&new Set(out.map(r=>r.id)).size===input.length&&out.every(r=>{let q=by.get(r.id);return q&&q.key===r.key&&q.order===r.order;});let sorted=out.every((r,i)=>!i||dir*(out[i-1].key<r.key?-1:out[i-1].key>r.key?1:0)<=0),changed=[];for(let r of out)for(let q of out)if(r.key===q.key&&r.order<q.order&&out.indexOf(r)>out.indexOf(q))changed.push(r.id,q.id);return {sorted,intact,stable:changed.length===0,changed:[...new Set(changed)]};}
const declaration=`#include <stdint.h>\n#include <stdlib.h>\n#include <string.h>\n#define MAXSIZE 32

typedef int32_t KeyType;

typedef struct {
    KeyType key;
    int id;                    // 身份随完整记录搬移
    int order;                 // 对照等值记录的原次序
} RedType;

typedef struct {
    RedType data[MAXSIZE];
    int length;
} SqList;

SqList L;                     // 图解 A、n 对应 L.data、L.length
RedType B[32], H[32], Rstore[32][32], Sstore[32][32];\nRedType (*R)[32]=Rstore,(*S)[32]=Sstore;\nint C[256],Lens[32],NextLens[32],Pos[32],Flag[32],W[64],Loser[64],gaps[32];\nint dir=1,ng,split,memory=4,poolSize=2,block=1,ways=3,bucketCount=4,nr,phase=1;\nint64_t minValue,maxValue,range;\nint comparisons,preComparisons,mainWrites,auxWrites,swaps,maxDepth,diskReads,diskWrites,rounds,ok=1,failAt,attempts;\nint depth;\nint EnterDepth(void){depth++;if(depth>maxDepth)maxDepth=depth;return 0;}\nint LeaveDepth(void){depth--;return 0;}\nint64_t Div(int64_t a,int64_t b){return a/b;}\nint64_t Min(int64_t a,int64_t b){return a<b?a:b;}\nint64_t Max(int64_t a,int64_t b){return a>b?a:b;}\nint Cmp(int64_t a,int64_t b){comparisons++;if(phase==0)preComparisons++;return dir*(a<b?-1:a>b?1:0);}\nint PutA(int i, RedType r) {
    L.data[i] = r;             // 写入完整记录并累计一次主区写入
    mainWrites++;
    return 0;
}\nint PutB(int i,RedType r){B[i]=r;auxWrites++;return 0;}\nint PutR(int r,int i,RedType v){R[r][i]=v;auxWrites++;return 0;}\nint PutS(int r,int i,RedType v){S[r][i]=v;auxWrites++;return 0;}\nint PutH(int i,RedType v){H[i]=v;auxWrites++;return 0;}\nint FlipRuns(void){RedType (*t)[32]=R;R=S;S=t;memcpy(Lens,NextLens,sizeof Lens);memset(NextLens,0,sizeof NextLens);return 0;}\nint ReadBlock(void){diskReads++;return 0;}\nint WriteBlock(void){diskWrites++;return 0;}\nint Mark(int a,int b,int kind){(void)a;(void)b;(void)kind;return 0;}\nint Alloc(void){attempts++;ok=!(failAt&&attempts==failAt);return ok;}\n`;
function cLine(line) {
  return line.replace(/\b(?:A|n)\b/g, name => name === 'A' ? 'L.data' : 'L.length');
}
function cSource(op){generate({operation:op,values:[],memory:32,trace:false});let seen=new Set();function visit(name){if(seen.has(name)||!R.functions[name])return;seen.add(name);for(let m of R.functions[name].text.matchAll(/\b([A-Za-z_]\w*)\(/g))visit(m[1]);}visit('Run'+op);let funcs=[...seen].map(k=>R.functions[k]),protos=funcs.map(f=>`${f.type} ${f.name}(${f.params||'void'});`).join('\n');let lines=funcs.flatMap(f=>R.source.slice(f.start-1,f.end));return declaration+'\n'+protos+'\n'+lines.map(cLine).join('\n');}
return {generate,parse,validate,catalog,cSource,declaration,get source(){return R.source.map(cLine);},R,copy};});
