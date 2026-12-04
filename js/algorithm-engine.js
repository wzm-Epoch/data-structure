(function(g,f){if(typeof module==='object')module.exports=f(require('./algorithm-runtime'),true);else g.AlgorithmEngine=f(g.AlgorithmRuntime,false);})(globalThis,function(R,node){
'use strict';if(node)for(const f of ['recursive','dp','search','techniques'])require('./algorithm-'+f);
const catalog={};
function add(id,title,group,entry,example,limit){catalog[id]={id,title,group,entry,example,limit};}
add('factorial','阶乘','递归与分治','Factorial',{n:6},'n=0..12');
for(const [id,title,entry] of [['fib','朴素斐波那契','Fib'],['memo','记忆化斐波那契','FibMemo'],['fibdp','递推斐波那契','FibDP']])add(id,title,'递归与分治',entry,{n:7},'n=0..10；F(0)=0，F(1)=1');
for(const [id,title,entry] of [['powrec','递归模快速幂','PowerRec'],['powiter','迭代模快速幂','PowerIter']])add(id,title,'递归与分治',entry,{base:3,exponent:13,mod:17},'底数绝对值≤10⁶；0≤指数≤10⁶；1≤模≤10⁶；乘积<10¹²');
for(const [id,title,entry] of [['maxdivide','分治最大子数组','RunDivide'],['maxlinear','线性最大子数组','MaxLinear'],['maxbrute','枚举最大子数组','MaxBrute']])add(id,title,'递归与分治',entry,{values:[-2,1,-3,4,-1,2,1,-5,4]},'≤10个int32；必须非空，空输入无有效解');
add('activity','活动选择','贪心','Activity',{activities:[[1,4],[3,5],[0,6],[5,7],[8,9],[5,9]]},'≤10项；整数[start,end)，|时刻|≤10⁶，start<end；按结束/开始/原身份排序');
add('fraction','分数背包','贪心','Fraction',{weights:[3,4,5],values:[5,6,7],capacity:6},'≤6项；正整数重量≤24，非负价值≤1000，容量0..24；按价值密度/原身份');
add('schedule','短任务优先','贪心','Schedule',{values:[4,2,7,1]},'≤10个正整数处理时长≤10⁶；全部同时可用，无抢占；最小化总完成时间');
for(const [id,title,entry] of [['greedycoin','贪心找零','GreedyCoin'],['coinmin','最少硬币DP','CoinMin'],['coincount','硬币组合计数','CoinCount']])add(id,title,id==='greedycoin'?'贪心':'动态规划',entry,{coins:[1,3,4],target:6},'≤6种正面值≤24，重复面值去重，目标0..24；允许重复选择，组合不计顺序');
for(const [id,title,entry] of [['pack2','0/1背包二维DP','Knapsack2'],['pack1','0/1背包一维DP','Knapsack1'],['complete','完全背包','CompletePack'],['packdfs','0/1背包回溯','PackBacktrack'],['bound','0/1背包分支限界','RunBound']])add(id,title,id==='bound'?'分支限界':id==='packdfs'?'回溯与搜索':'动态规划',entry,{weights:[2,3,4],values:[3,4,5],capacity:6},'≤6件；重量1..24、价值0..1000、容量0..24；等值物品身份不同，求一个最优解；可不装满');
for(const [id,title,entry] of [['lcs','最长公共子序列','LCS'],['edit','编辑距离','Edit']])add(id,title,'动态规划',entry,{text:'ABCBDAB',other:'BDCABA'},'两串各≤12字符，ASCII 32..126，保留空格；编辑插/删/替换代价各1');
add('lis','严格递增子序列','动态规划','LIS',{values:[3,1,2,2,5,4]},'≤10个int32，严格递增；O(n²)，不使用tails冒充实际路径');
for(const [id,title] of [['gridcount','网格路径计数'],['gridmin','网格最小路径和']])add(id,title,'动态规划','Grid',{grid:[[1,3,1],[1,5,1],[4,2,1]]},'矩形1..4行/列，元素绝对值≤10⁶；仅向右、下，无障碍；空网格无有效解');
add('matrix','矩阵链乘','动态规划','Matrix',{dimensions:[10,20,5,30]},'进阶；1..6个矩阵，相邻维度兼容由维度链给出，维度1..100');
for(const [id,title,entry] of [['permutation','全排列','Permute'],['subset','子集','Subset'],['choose','固定数量组合','Choose']])add(id,title,'回溯与搜索',entry,{values:[1,1,2],dedup:true,k:2},'≤5项；排列/子集可按值去重，或按位置身份区分；组合按位置，k=0..n');
add('sum','正整数组合求和','回溯与搜索','SumSearch',{values:[2,3,6,7],target:7},'≤5种正整数≤24，去重升序；目标0..12；允许重复选择');
add('queens','N皇后','回溯与搜索','Queen',{n:4},'n=0..6；逐行放置，列从0起，n=0有一个空方案');
for(const [id,title] of [['mazefirst','迷宫一个可行路径'],['mazeshort','迷宫最短路径BFS'],['mazeall','迷宫全部简单路径']])add(id,title,'回溯与搜索','Maze',{grid:[[0,0,0],[0,1,0],[0,0,0]]},'1..3行/列，0通路/1障碍；左上到右下，右/下/左/上；DFS第一条不保证最短');
add('twosum','有序两数之和','常用技巧','TwoSum',{values:[1,2,4,7,9],target:9},'≤10个升序int32，使用不同下标；目标为安全整数，求一个解');
add('merge','合并有序序列','常用技巧','MergeSorted',{values:[1,3,5],other:[2,3,4]},'各≤10个升序int32，相等先左；复用排序章另有完整记录归并');
for(const [id,title,entry] of [['window','固定窗口最大和','Window'],['monoqueue','滑动窗口最大值','MonoQueue']])add(id,title,'常用技巧',entry,{values:[1,3,-1,-3,5,3,6,7],window:3},'≤10个int32；1≤窗口≤n，空数组无合法窗口');
add('unique','最长无重复字符子串','常用技巧','Unique',{text:'abcabcbb'},'≤12字符，ASCII 32..126，保留空格，空串长度0');
for(const [id,title,entry] of [['prefix','前缀与区间和','Prefix'],['difference','差分区间增量','Difference']])add(id,title,'常用技巧',entry,{values:[2,-1,3,4],left:1,right:3,delta:5},'≤10个int32，0≤left≤right<n；增量为int32，累加int64');
for(const [id,title,entry] of [['nextgreater','单调栈下一个更大','NextGreater'],['nextscan','普通扫描下一个更大','NextScan']])add(id,title,'常用技巧',entry,{values:[2,2,1,4,3]},'≤10个int32；严格更大，相等不弹栈；输出下标-1表示不存在（不是关键字）');
add('capacity','二分答案：有序分段容量','常用技巧','Capacity',{values:[7,2,5,10,8],parts:2},'≤10个非负int32；1..10段，至多parts个非空连续段，空输入容量0');
for(const [id,kind] of [['activity',0],['fraction',1],['schedule',2],['bound',1]]){const c=catalog[id],name='Ordered'+c.entry;R.define(name,'','v','preparing = 1;\nOrder('+kind+');\npreparing = 0;\nv = '+c.entry+'();\nreturn v;');c.entry=name;}
for(const id of ['permutation','subset','choose','sum','queens']){const c=catalog[id],f=R.functions[c.entry],name='Solve'+c.entry;R.define(name,f.params,'',f.name+'('+f.params+');\nif (total == 0) {\nvalid = 0;\n}\nreturn total;');c.entry=name;}
R.compile();
const scalarNames=['n','m','cap','target','mod','window','left','right','delta','parts','choose','dedup','mode','valid','total','outL','outR','valueNum','valueDen','found','best','bestMask','preparing'];
const arrayNames=['A','B','Id','X','D','K','R','Prev','Mask','Hist','P','Used','Q','Last','DR','DC','LD','LW','LV','LM','LU','Live'];
const integer=(v,lo,hi,name)=>{if(!Number.isSafeInteger(v)||v<lo||v>hi)throw Error(name+'须为'+lo+'..'+hi+'的整数');return v;};
const list=(v,max=10,lo=-2147483648,hi=2147483647)=>{if(!Array.isArray(v)||v.length>max)throw Error('数组最多'+max+'项');return v.map(x=>integer(x,lo,hi,'数组元素'));};
const text=v=>{if(typeof v!=='string'||v.length>12||/[^\x20-\x7e]/.test(v))throw Error('字符串须为≤12个可打印ASCII（保留空格）');return [...v].map(x=>x.charCodeAt(0));};
function prepare(id,input){const c=catalog[id];if(!c)throw Error('未知算法');if(!input||typeof input!=='object'||Array.isArray(input))throw Error('输入应为JSON对象');const s={input:R.copy(input),solutions:[],maxDepth:0,done:false,complete:false};for(const k of scalarNames)s[k]=0;s.valid=1;s.valueDen=1;s.outL=-1;s.outR=-1;for(const k of arrayNames)s[k]=Array(k==='Last'?95:k==='D'||k==='K'||k==='R'||k==='Hist'?280:k==='LD'||k==='LW'||k==='LV'||k==='LM'||k==='LU'||k==='Live'?128:32).fill(0);s.Last.fill(-1);s.P.fill(-1);s.D.fill(null);s.Prev.fill(-1);s.DR=[0,1,0,-1];s.DC=[1,0,-1,0];let args=[];
if(['factorial','fib','memo','fibdp','queens'].includes(id)){s.n=integer(input.n,0,id==='factorial'?12:id==='queens'?6:10,'n');if(id!=='fibdp')args=[s.n];if(id==='queens')args=[0];}
else if(id.startsWith('pow')){s.mod=integer(input.mod,1,1000000,'模');const base=integer(input.base,-1000000,1000000,'底数');args=[((base%s.mod)+s.mod)%s.mod,integer(input.exponent,0,1000000,'指数')];}
else if(['lcs','edit','unique'].includes(id)){const a=text(input.text),b=id==='unique'?[]:text(input.other);s.n=a.length;s.m=b.length;s.A.splice(0,a.length,...a);s.B.splice(0,b.length,...b);}
else if(id.startsWith('grid')||id.startsWith('maze')){const grid=input.grid,limit=id.startsWith('maze')?3:4;if(!Array.isArray(grid)||grid.length>limit)throw Error('非法网格');if(grid.some(row=>!Array.isArray(row)||row.length!==grid[0].length))throw Error('网格须矩形');if(grid.length===0||grid[0].length===0){s.valid=0;return {s,args,empty:true};}s.n=grid.length;s.m=grid[0].length;if(s.m>limit)throw Error('网格列数超限');const a=grid.flatMap(row=>{if(!Array.isArray(row)||row.length!==s.m)throw Error('网格须矩形');return list(row,limit,id.startsWith('maze')?0:-1000000,id.startsWith('maze')?1:1000000);});s.A.splice(0,a.length,...a);s.mode=id==='gridcount'?0:id==='gridmin'?1:id==='mazeshort'?1:id==='mazeall'?2:0;}
else if(id==='activity'){if(!Array.isArray(input.activities)||input.activities.length>10)throw Error('活动最多10项');const a=input.activities.map((v,i)=>{const p=list(v,2,-1000000,1000000);if(p.length!==2||p[0]>=p[1])throw Error('活动须start<end');return {a:p[0],b:p[1],i};});s.n=a.length;a.forEach((v,i)=>{s.A[i]=v.a;s.B[i]=v.b;s.Id[i]=v.i;});}
else if(['pack2','pack1','complete','packdfs','bound','fraction'].includes(id)){let w=list(input.weights,6,1,24),v=list(input.values,6,0,1000);if(w.length!==v.length)throw Error('重量和价值数量须相同');s.cap=integer(input.capacity,0,24,'容量');let items=w.map((a,i)=>({a,b:v[i],i}));s.n=w.length;items.forEach((v,i)=>{s.A[i]=v.a;s.B[i]=v.b;s.Id[i]=v.i;});}
else if(id==='matrix'){const a=list(input.dimensions,7,1,100);if(a.length<2)throw Error('至少两个维度');s.n=a.length-1;s.A.splice(0,a.length,...a);}
else{let a=list(input.coins??input.values,id==='sum'||['permutation','subset','choose'].includes(id)?5:10);if(['greedycoin','coinmin','coincount','sum'].includes(id)){a=list(input.coins??input.values,id==='sum'?5:6,1,24);a=[...new Set(a)].sort((a,b)=>a-b);s.target=integer(input.target,0,id==='sum'?12:24,'目标');}
if(['permutation','subset','choose'].includes(id)){if(input.dedup!==undefined&&typeof input.dedup!=='boolean')throw Error('dedup须为布尔值');s.dedup=input.dedup===false?0:1;if(s.dedup&&id!=='choose')a=a.map((v,i)=>({v,i})).sort((x,y)=>x.v-y.v||x.i-y.i).map(x=>x.v);if(id==='choose')s.choose=integer(input.k,0,a.length,'k');args=id==='permutation'?[0]:[0,0];}
if(id==='sum')args=[0,0,0];s.n=a.length;s.A.splice(0,a.length,...a);a.forEach((v,i)=>s.Id[i]=i);
if(id==='schedule'){a=list(input.values,10,1,1000000);a=a.map((v,i)=>({v,i}));a.forEach((v,i)=>{s.A[i]=v.v;s.Id[i]=v.i;});}
if(['twosum','merge'].includes(id)){if(a.some((v,i)=>i&&v<a[i-1]))throw Error('需要非递减有序输入');if(id==='twosum')s.target=integer(input.target,-4294967296,4294967294,'目标');else{const b=list(input.other);if(b.some((v,i)=>i&&v<b[i-1]))throw Error('右序列须有序');s.m=b.length;s.B.splice(0,b.length,...b);}}
if(['window','monoqueue'].includes(id))s.window=integer(input.window,1,s.n,'窗口');
if(['prefix','difference'].includes(id)){s.left=integer(input.left,0,s.n-1,'left');s.right=integer(input.right,s.left,s.n-1,'right');if(id==='difference')s.delta=integer(input.delta,-2147483648,2147483647,'delta');}
if(id==='capacity'){if(a.some(x=>x<0))throw Error('容量判定要求非负元素');s.parts=integer(input.parts,1,10,'段数');}}
return {s,args};}
const dpFields = {D:'DP.value', K:'DP.known', R:'DP.reachable'};
function cReference(name) {
  return dpFields[name] ?? name;
}
function cLine(line) {
  return line.replace(/\b(?:D|K|R)(?=\[)/g, cReference);
}
const code = R.source.map(cLine);

function generate({operation,input,trace=true}){const c=catalog[operation],p=prepare(operation,input),initial=R.copy(p.s);let t;if(p.empty){const a={...p.s,line:null,event:'initial',explanation:'尚未执行',frames:[],tree:[],reads:[],changed:[],counters:{calls:0,conditions:0,updates:0,nodes:0,prunes:0,comparisons:0,preComparisons:0,enqueues:0}};const b=R.copy(a);Object.assign(b,{done:true,complete:true,answer:0,event:'done',explanation:'空网格无有效解'});t={steps:trace?[a,b]:[b],result:b};}else t=R.run(p.s,c.entry,p.args,trace);return {...t,operation,input:R.copy(input),initial,args:p.args,code,entry:c.entry};}
const helpers=`#define __USE_MINGW_ANSI_STDIO 1\n#include <stdint.h>\n#include <stdio.h>\nint64_t ${scalarNames.join(',')};\n#define MAXSTATE 512

typedef struct {
    int64_t value[MAXSTATE];
    int64_t known[MAXSTATE];     // 是否已计算
    int64_t reachable[MAXSTATE]; // 已计算项是否可达
} DPTable;

DPTable DP;                    // 图解 D/K/R 分别对应 value/known/reachable
int64_t ${arrayNames.filter(name => !(name in dpFields)).map(name => name + '[MAXSTATE]').join(', ')};
int64_t calls,conditions,updates,nodes,prunes,comparisons,preComparisons,enqueues,traceDepth,maxDepth;\nint64_t Sol[32][32],SolLen[32],saved;\nint64_t Div(int64_t a,int64_t b){return a/b;}\nint64_t Min(int64_t a,int64_t b){return a<b?a:b;}\nint64_t Max(int64_t a,int64_t b){return a>b?a:b;}\nint64_t Abs(int64_t a){return a<0?-a:a;}\nint64_t Cmp(int64_t a,int64_t b){comparisons++;if(preparing)preComparisons++;return a<b?-1:a>b?1:0;}\nint64_t Get(int64_t i) {
    return DP.value[i];         // 调用方已确认该项已计算且可达
}
int64_t Set(int64_t i, int64_t v) {
    DP.value[i] = v;
    DP.known[i] = 1;
    DP.reachable[i] = 1;
    updates++;
    return 0;
}
int64_t Unreach(int64_t i) {
    DP.value[i] = 0;
    DP.known[i] = 1;
    DP.reachable[i] = 0;
    return 0;
}
int64_t Save(int64_t len){total++;if(saved<32){SolLen[saved]=len;for(int i=0;i<len;i++)Sol[saved][i]=P[i];saved++;}return 0;}\nint64_t Undo(int64_t i){P[i]=-1;return 0;}\nint64_t Node(void){nodes++;return 0;}\nint64_t Prune(void){prunes++;return 0;}\nint64_t Enqueue(void){enqueues++;return 0;}\nint64_t Test(int64_t v){conditions++;return v;}\nint64_t Write(int64_t *p,int64_t v){*p=v;updates++;return v;}\nint64_t Ret(int64_t v){traceDepth--;return v;}\n`;
function cSource(){const protos=Object.values(R.functions).map(f=>`int64_t ${f.name}(${f.params?f.params.split(',').map(p=>'int64_t '+p.trim()).join(', '):'void'});`).join('\n');const body=R.source.map(l=>{if(/^int64_t .*\{$/.test(l))return l+'\n    calls++; traceDepth++; if(traceDepth>maxDepth)maxDepth=traceDepth;';if(/^\s*(if|while) \(/.test(l))return l.replace(/^(\s*(?:if|while)) \((.*)\) \{$/,'$1 (Test($2)) {');if(/^\s*return /.test(l))return l.replace(/return (.*);/,'return Ret($1);');return l.replace(/^(\s*)(\w+\[.*?\]) = (.*);$/,'$1Write(&$2,$3);');}).map(cLine).join('\n');return '/* 原创固定语句模型；调用前须满足页面输入契约。计数插桩不改变算法选择。 */\n'+helpers+protos+'\n'+body;}
function cProgram(t){const s=t.initial;let init=scalarNames.map(k=>`${k}=${s[k]};`).join('');for(const k of arrayNames)init+=s[k].map((v,i)=>`${cReference(k)}[${i}]=${v??0};`).join('');const keys=['calls','conditions','updates','nodes','prunes','comparisons','preComparisons','enqueues','maxDepth'];return cSource()+`\nint main(void){${init}int64_t answer=${s.valid?t.entry+'('+t.args.join(',')+')':'0'};printf("%lld %lld %lld %lld %lld %lld %lld\\n",(long long)answer,(long long)valid,(long long)total,(long long)outL,(long long)outR,(long long)valueNum,(long long)valueDen);printf("${keys.map(()=>'%lld').join(' ')}\\n",${keys.map(k=>'(long long)'+k).join(',')});`+['P','X','B','D','K','R','Prev','Mask','Hist'].map(k=>`for(int i=0;i<${s[k].length};i++)printf("%lld ",(long long)${cReference(k)}[i]);printf("\\n");`).join('')+'printf("%lld\\n",(long long)saved);for(int i=0;i<saved;i++){printf("%lld ",(long long)SolLen[i]);for(int j=0;j<SolLen[i];j++)printf("%lld ",(long long)Sol[i][j]);printf("\\n");}return 0;}';}
return {catalog,prepare,generate,declaration:helpers,cSource,cProgram,scalarNames,arrayNames};
});
