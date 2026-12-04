(function(g,f){if(typeof module==='object'){const R=require('./search-runtime');for(const p of ['array','binary','multiway','hash'])require('./search-'+p);module.exports=f(R);}else g.SearchEngine=f(g.SearchRuntime);})(globalThis,function(R){
'use strict';const copy=R.copy,catalog={};
for(const [kind,names]of Object.entries({array:[['sequential','普通顺序','Sequential'],['sentinel','额外哨兵','Sentinel'],['binary','迭代折半','Binary'],['recursive','递归折半','BinaryRec'],['firstEqual','第一个等于','FirstEqual'],['lastEqual','最后一个等于','LastEqual'],['firstGE','第一个大于等于','FirstGE'],['firstGT','第一个大于','FirstGT'],['block','分块查找','Block']]}))for(const [id,title,fn]of names)catalog[id]={id,title,fn,kind};
for(const kind of ['bst','avl','rb','btree','bplus','linear','quadratic','double','chain']){
for(const op of ['find','insert','delete']){const binary=['bst','avl'].includes(kind),multi=['btree','bplus'].includes(kind),open=['linear','quadratic','double'].includes(kind);let fn=binary?{find:'Find',insert:'Insert',delete:'Delete'}[op]:multi?{find:'MultiFind',insert:'MultiInsert',delete:'MultiDelete'}[op]:open?'Hash'+op[0].toUpperCase()+op.slice(1):kind==='chain'?'Chain'+op[0].toUpperCase()+op.slice(1):{find:'Find',insert:'RBInsert',delete:'RBDelete'}[op];if(binary&&op!=='find'){const name=kind+op;R.define(name,'int','','SearchNode *p',`p = ${fn}(root,key);\nroot = p;\nreturn status;`);fn=name;}catalog[kind+'-'+op]={id:kind+'-'+op,title:({bst:'BST',avl:'AVL',rb:'红黑树',btree:'B树',bplus:'B+树',linear:'线性探测',quadratic:'二次探测',double:'双重散列',chain:'链地址'})[kind]+' · '+({find:'查找',insert:'插入',delete:'删除'})[op],kind,fn,op};}}
for(const [op,title,fn]of [['min','最小值','Minimum'],['max','最大值','Maximum'],['pred','前驱','Predecessor'],['succ','后继','Successor'],['inorder','中序与有序性','Inorder']])catalog['bst-'+op]={id:'bst-'+op,title:'BST · '+title,kind:'bst',fn,op};
catalog['bplus-range']={id:'bplus-range',title:'B+树 · 闭区间范围',kind:'bplus',fn:'Range',op:'range'};catalog['bplus-scan']={id:'bplus-scan',title:'B+树 · 叶链扫描',kind:'bplus',fn:'Scan',op:'scan'};
R.compile();
const int=v=>{if(!Number.isInteger(v)||v< -2147483648||v>2147483647)throw Error('关键字必须是32位整数');return v;};
function parse(text){let a;if(Array.isArray(text))a=copy(text);else {text=String(text??'').trim();try{a=text.startsWith('[')?JSON.parse(text):text?text.split(/[\s,，]+/).map(x=>{if(!/^-?\d+$/.test(x))throw Error();return Number(x);}):[];}catch{throw Error('请输入整数列表或JSON数组');}}if(!Array.isArray(a)||a.length>32)throw Error('网页输入最多32个整数');a.forEach(int);return a;}
function blank(kind,values,o){return {kind,A:values,T:Array(33).fill(0),n:values.length,key:int(o.key??7),root:0,nodes:{},nil:{left:0,right:0,parent:0,next:0,color:0,height:0,count:0,leaf:1},nextId:1,freed:[],out:Array(64).fill(0),oc:0,visited:[],probePath:[],comparisons:0,visits:0,probes:0,rotations:0,splits:0,merges:0,indexComparisons:0,blockComparisons:0,phase:0,comparison:null,attempts:0,failAt:0,ok:1,status:0,avl:Number(kind==='avl'),plus:Number(kind==='bplus'),extraBlack:0,m:o.m??3,M:o.M??7,scheme:{linear:0,quadratic:1,double:2}[kind]??0,states:Array(31).fill(0),table:Array(31).fill(0),buckets:Array(31).fill(0),reserved:Array(16).fill(0),rc:0,rp:0,reserveNeed:8,slot:-1,blockMax:[],blockStart:[],blockEnd:[],blockCount:0,indexBinary:Number(!!o.indexBinary),breakFlag:0};}
function invoke(s,lesson,trace=true,a,b){s.status=0;s.done=false;s.oc=0;let args=[];if(['Find','Insert','Delete','MultiFind'].includes(lesson.fn))args=[s.root,s.key];else if(['Minimum','Maximum','Inorder'].includes(lesson.fn))args=[s.root];else if(['Predecessor','Successor'].includes(lesson.fn)){if(!keys(s).includes(s.key))throw Error('前驱/后继观察需要选择一个存在的关键字');args=[s.root,s.key];}else if(lesson.fn==='BinaryRec')args=[0,s.n-1];else if(lesson.fn==='Range')args=[a,b];else if(lesson.kind!=='array'&&!['Scan'].includes(lesson.fn)&&!lesson.fn.startsWith('bst')&&!lesson.fn.startsWith('avl'))args=[s.key];return R.run(s,lesson.fn,args,{trace});}
function generate(o={}){const operation=o.operation||'binary',lesson=catalog[operation];if(!lesson)throw Error('未知查找算法');const values=parse(o.values??[2,4,7,7,9,13]),kind=lesson.kind;let s=blank(kind,values,o);if(![3,4,5].includes(s.m))throw Error('B/B+树阶数只支持3、4、5');if(![7,11,13,17].includes(s.M))throw Error('散列表长须为7、11、13或17');if(lesson.kind==='array'){
if(!['sequential','sentinel','block'].includes(operation)&&values.some((v,i)=>i&&values[i-1]>v))throw Error('折半及边界查找要求非降序输入；请显式排序后重新生成');
if(operation==='block'){const size=o.blockSize??3;if(!Number.isInteger(size)||size<1||size>32)throw Error('块大小须为1..32');for(let i=0;i<values.length;i+=size){const block=values.slice(i,i+size);s.blockStart.push(i);s.blockEnd.push(i+block.length-1);s.blockMax.push(Math.max(...block));if(i&&s.blockMax.at(-2)>Math.min(...block))throw Error('块间值域不满足max(前块)≤min(后块)，不能只检查最大值递增');}s.blockCount=s.blockMax.length;}
}else if(o.state){s=copy(o.state);if(s.kind!==kind)throw Error('续接结构类型不一致');s.key=int(o.key??7);s.failAt=0;s.ok=1;s.freed=[];s.out=Array(64).fill(0);s.oc=0;assertValid(s);if((['btree','bplus'].includes(kind)&&s.m!==(o.m??s.m))||(['linear','quadratic','double','chain'].includes(kind)&&s.M!==(o.M??s.M)))throw Error('修改结构参数后请从初始数据重新生成');}
else {const build=catalog[kind+'-insert'];for(const key of values){s.key=key;const r=invoke(s,build,false);s=r.result;if(!s.ok)throw Error('初始结构申请失败');if(s.status===-1)throw Error('初始数据无法全部插入：请增大表长或改变冲突方案');}}
const preparation=Object.fromEntries(['comparisons','visits','probes','rotations','splits','merges','attempts'].map(k=>[k,s[k]]));for(const k of ['comparisons','visits','probes','rotations','splits','merges','indexComparisons','blockComparisons','attempts'])s[k]=0;s.visited=[];s.probePath=[];s.comparison=null;s.freed=[];s.key=int(o.key??7);s.failAt=o.failAt??0;s.ok=1;if(!Number.isInteger(s.failAt)||s.failAt<0||s.failAt>64)throw Error('申请失败次数须为0..64，0关闭');
let sequence=o.sequence??[];if(typeof sequence==='string'){try{sequence=JSON.parse(sequence||'[]');}catch{throw Error('操作序列须为JSON，如[["insert",8],["delete",2]]');}}if(!Array.isArray(sequence)||sequence.length>32)throw Error('操作序列最多32项');if(sequence.length&&kind==='array')throw Error('数组查找不使用插入删除序列');const todo=sequence.length?sequence:[[lesson.op??'run',s.key]],steps=[],results=[];let result;
for(let j=0;j<todo.length;j++){const item=todo[j];if(!Array.isArray(item)||item.length!==2||typeof item[0]!=='string')throw Error('每项应为[操作,关键字]');s.key=int(item[1]);const selected=sequence.length?catalog[kind+'-'+item[0]]:lesson;if(!selected)throw Error('序列操作只支持该结构的find/insert/delete');let a=int(o.a??s.key),b=int(o.b??20);if(selected.op==='range'&&a>b)throw Error('范围下界不能大于上界');s.sequenceIndex=j;s.currentOperation=selected.id;if(selected.op==='insert'&&keys(s).length>=32&&!keys(s).includes(s.key))throw Error('网页最多32个集合关键字；这是展示上限，不是树或链的算法容量');const t=invoke(s,selected,o.trace!==false,a,b);result=t.result;steps.push(...(j?t.steps.slice(1):t.steps));results.push({operation:selected.id,key:s.key,result:result.result,status:result.status,ok:result.ok});s=copy(result);if(!s.ok)break;}
const validation=assertValid(result);const rotationChecks=rotationAudit(steps);return {operation,lesson,options:copy(o),steps,result,results,validation,preparation,rotationChecks};}
function keys(s){if(s.kind==='array')return [...s.A];if(['linear','quadratic','double'].includes(s.kind))return s.states.slice(0,s.M).flatMap((v,i)=>v===1?[s.table[i]]:[]).sort((a,b)=>a-b);if(s.kind==='chain')return Object.values(s.nodes).map(n=>n.key).sort((a,b)=>a-b);const out=[];function walk(p){if(!p)return;const n=s.nodes[p];if(!n)throw Error('无效链接');if(['btree','bplus'].includes(s.kind)){if(n.leaf){out.push(...n.keys.slice(0,n.count));return;}for(let i=0;i<=n.count;i++){walk(n.child[i]);if(i<n.count&&!s.plus)out.push(n.keys[i]);}}else{walk(n.left);out.push(n.key);walk(n.right);}}walk(s.root);return out;}
function assertValid(s){if(s.kind==='array')return {ok:true,keys:keys(s),height:0};const seen=new Set(),leaves=[],depths=new Set();let height=0;const die=m=>{throw Error('结构不变量失败：'+m);};
function binary(p,lo,hi,parent=0){if(!p)return {h:0,bh:1};if(seen.has(p)||!s.nodes[p])die('环、共享或无效节点');seen.add(p);const n=s.nodes[p];if(!(n.key>lo&&n.key<hi))die('BST顺序');if(s.kind==='rb'&&n.parent!==parent)die('父链接');const l=binary(n.left,lo,n.key,p),r=binary(n.right,n.key,hi,p),h=1+Math.max(l.h,r.h);if(s.kind==='avl'&&(Math.abs(l.h-r.h)>1||n.height!==h))die('AVL高度或平衡');if(s.kind==='rb'){if(![0,1].includes(n.color))die('非法颜色');if(n.color&&((s.nodes[n.left]?.color||0)||(s.nodes[n.right]?.color||0)))die('连续红');if(l.bh!==r.bh)die('黑高');}return {h,bh:l.bh+(n.color===0?1:0)};}
function multi(p,lo,hi,depth){if(!p||seen.has(p)||!s.nodes[p])die('多路孩子链接');seen.add(p);const n=s.nodes[p],a=n.keys.slice(0,n.count),min=s.plus&&n.leaf?Math.floor(s.m/2):Math.ceil(s.m/2)-1;if(n.count< (p===s.root?1:min)||n.count>s.m-1)die('节点容量');for(let i=0;i<a.length;i++)if(!(a[i]>=lo&&a[i]<hi)||i&&a[i]<=a[i-1])die('多路键序/值域');if(n.leaf){leaves.push(p);depths.add(depth);height=depth;return a[0];}for(let i=0;i<=n.count;i++){const lower=i?a[i-1]:lo,upper=i<n.count?a[i]:hi;const v=multi(n.child[i],s.plus?lower:(i?lower+0.5:lower),upper,depth+1);if(s.plus&&i&&a[i-1]!==v)die('B+右子树最小值');}return s.plus?leftmost(s,n.child[0]):a[0];}
function leftmost(st,p){while(!st.nodes[p].leaf)p=st.nodes[p].child[0];return st.nodes[p].keys[0];}
if(['bst','avl','rb'].includes(s.kind)){height=binary(s.root,-Infinity,Infinity).h;if(s.kind==='rb'&&s.root&&s.nodes[s.root].color!==0)die('根不黑');}
else if(['btree','bplus'].includes(s.kind)){if(s.root)multi(s.root,-Infinity,Infinity,1);if(depths.size>1)die('叶深不一致');if(s.plus)leaves.forEach((p,i)=>{if(s.nodes[p].next!==(leaves[i+1]||0)||s.nodes[p].prev!==(leaves[i-1]||0))die('叶链');});}
else if(s.kind==='chain'){for(let h=0;h<s.M;h++){let p=s.buckets[h];while(p){if(seen.has(p)||!s.nodes[p])die('桶链');seen.add(p);const n=s.nodes[p];if(((n.key%s.M)+s.M)%s.M!==h)die('桶编号');p=n.next;}}}
else {for(let j=0;j<s.M;j++)if(s.states[j]===1){const k=s.table[j],h=((k%s.M)+s.M)%s.M,d=1+((k%(s.M-1))+(s.M-1))%(s.M-1);let found=false;for(let i=0;i<s.M;i++){const x=(h+(s.scheme===0?i:s.scheme===1?i*i:i*d))%s.M;if(s.states[x]===0)break;if(x===j){found=true;break;}}if(!found)die('占用键不可查回');}return {ok:true,keys:keys(s),height:0};}
if(seen.size!==Object.keys(s.nodes).length)die('不可达分配节点');const a=keys(s);if(new Set(a).size!==a.length)die('集合重复');return {ok:true,keys:a,height};}

function rotationAudit(steps){const checks=[],active=[];const order=(s,p,seen=new Set())=>{if(!p)return [];if(seen.has(p)||!s.nodes[p])throw Error('旋转子树存在环或无效链接');seen.add(p);const n=s.nodes[p];return [...order(s,n.left,seen),[p,n.key],...order(s,n.right,seen)];};for(let i=0;i<steps.length;i++){const s=steps[i],f=s.frames.at(-1);if(!f||!['RotateLeft','RotateRight','RBLeft','RBRight'].includes(f.name))continue;if(s.event==='call'&&s.line===R.functions[f.name].start)active.push({name:f.name,depth:s.frames.length,index:i,root:f.vars.p});if(s.event==='return'&&f.returnValue!==undefined){const at=active.findLastIndex(a=>a.name===f.name&&a.depth===s.frames.length);if(at<0)continue;const a=active.splice(at,1)[0],p=f.name.startsWith('RB')?f.vars.q:f.returnValue,before=order(steps[a.index],a.root),after=order(s,p);if(JSON.stringify(before)!==JSON.stringify(after))throw Error('旋转中序或节点身份发生变化');checks.push({name:a.name,beforeIndex:a.index,afterIndex:i,beforeRoot:a.root,afterRoot:p,order:after});}}return checks;}

function declaration(){return `#include <stdint.h>
#include <stdlib.h>
#include <stdio.h>
#define CAP 1024
#define RED 1
#define BLACK 0
#define EMPTY 0
#define FULL 1
#define DELETED 2
typedef int32_t KeyType;

typedef struct SearchNode {
    int id;
    KeyType key;                        // 二叉树或链地址结点的关键字
    struct SearchNode *left, *right, *parent;
    struct SearchNode *next, *prev;
    int color, height, count, leaf;
    KeyType keys[8];                    // 多路树结点的关键字
    struct SearchNode *child[8];
} SearchNode;

// BST、AVL 和红黑树使用同一申请池中的二叉搜索树结点。
typedef SearchNode BSTNode;
static SearchNode *root, *pool[CAP], *buckets[31], *reserved[16];
static KeyType A[33], T[33], key, table[31], blockMax[33];
static int out[64], oc, n, m = 3, M = 7, avl, plus, scheme, states[31];
static int comparisons,visits,probes,rotations,splits,merges,indexComparisons,blockComparisons,phase,attempts,failAt,ok=1,status,extraBlack,nextId=1,rc,rp,reserveNeed=8,slot=-1;
static int blockCount,blockStart[33],blockEnd[33],indexBinary,breakFlag;
/* 本章以NULL表示共享黑NIL；不得读取其关键字。字段读取经解释模型处理，C用以下安全访问改写。根父NULL，修复另传xParent。 */
static int Div(int a,int b){return a/b;}
static int Max(int a,int b){return a>b?a:b;}
static int Norm(int64_t k,int m){return (int)((k%m+m)%m);}
static int Cmp(KeyType a, KeyType b){comparisons++;if(phase==1)indexComparisons++;if(phase==2)blockComparisons++;return a<b?-1:a>b?1:0;}
static SearchNode *Visit(SearchNode *p){if(p)visits++;return p;}
static int Probe(int i){probes++;return i;}
static SearchNode *New(void){attempts++;if(nextId>=CAP){ok=0;return NULL;}if(failAt&&attempts==failAt){ok=0;return NULL;}SearchNode *p=calloc(1,sizeof *p);if(!p){ok=0;return NULL;}p->id=nextId++;p->height=1;p->leaf=1;pool[p->id]=p;return p;}
static int Release(SearchNode *p){pool[p->id]=NULL;free(p);return 0;}
/* 调用方校验输入、CAP及集合结构，初始化全局状态，最后按pool释放。
   普通数组失败0；Find/MultiFind/ChainFind指针失败NULL；开放定址查找返回槽号+1。
   B/B+插入预留8节点(网页最多32数据键，足够路径分裂)，失败清理预留并保持原树。
   下载片段不含main。int在目标C环境须至少32位。 */
`+Object.values(R.functions).map(f=>R.signature(f)+';').join('\n')+'\n';}
// NULL充当黑NIL时，颜色与空孩子读取使用安全函数；写入仍只允许非NULL。
function cSource(){return R.source.map(line=>line.replace(/\b([A-Za-z_]\w*)->color\b(?!\s*=(?!=))/g,'Color($1)').replace(/\b([A-Za-z_]\w*)->(left|right)\b(?!\s*=(?!=))/g,'Child($1,$2)').replace(/Child\((\w+),left\)/g,'Left($1)').replace(/Child\((\w+),right\)/g,'Right($1)')).join('\n');}
const safe='static int Color(SearchNode *p){return p?p->color:BLACK;}\nstatic SearchNode *Left(SearchNode *p){return p?p->left:NULL;}\nstatic SearchNode *Right(SearchNode *p){return p?p->right:NULL;}\n';
function dependencies(id){const seen=new Set();function visit(fn){if(seen.has(fn))return;seen.add(fn);const f=R.functions[fn];for(const name of Object.keys(R.functions))if(new RegExp('\\b'+name+'\\s*\\(').test(f.text))visit(name);}if(id)visit(catalog[id].fn);else Object.keys(R.functions).forEach(visit);return seen;}
function snippet(id){const needed=dependencies(id),lines=cSource().split('\n');return declaration()+safe+Object.values(R.functions).filter(f=>needed.has(f.name)).map(f=>lines.slice(f.start-1,f.end).join('\n')).join('\n');}
function compare(options,operations,queries){const q=parse(queries),rows=[];if(!q.length)throw Error('查询样本不能为空');for(const operation of operations){const runs=q.map(key=>generate({...options,operation,key,trace:false}));const cost=r=>({comparisons:r.result.comparisons,visits:r.result.visits,probes:r.result.probes,rotations:r.result.rotations,splits:r.result.splits,merges:r.result.merges,index:r.result.indexComparisons,inside:r.result.blockComparisons});const members=new Set(parse(options.values));const items=runs.map((r,i)=>({key:q[i],success:members.has(q[i]),probability:1/q.length,result:r.result.result,...cost(r)}));const asl=success=>{const a=items.filter(x=>x.success===success);return a.length?{count:a.length,comparisons:a.reduce((z,x)=>z+x.comparisons,0)/a.length,visits:a.reduce((z,x)=>z+x.visits,0)/a.length,probes:a.reduce((z,x)=>z+x.probes,0)/a.length}:null;};rows.push({operation,items,success:asl(true),failure:asl(false)});}return rows;}
return {catalog,generate,parse,int,copy,keys,assertValid,compare,declaration,snippet,cSource,dependencies,get source(){return cSource().split('\n');},functions:R.functions};});
