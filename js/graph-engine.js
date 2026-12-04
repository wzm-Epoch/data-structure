(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.GraphEngine=api;})(this,function(){
'use strict';
const INF=1000000000000000, CAP=8, copy=x=>JSON.parse(JSON.stringify(x));
function validate(input){const g=copy(input);if(!g||!Array.isArray(g.vertices)||!Array.isArray(g.edges)||typeof g.directed!=='boolean'||typeof g.weighted!=='boolean')throw Error('图必须包含vertices、edges、directed和weighted');if(g.vertices.length>CAP)throw Error('网页最多8顶点');const ids=new Set(),labels=new Set();for(const v of g.vertices){if(!Number.isSafeInteger(v.id)||v.id<1||ids.has(v.id))throw Error('顶点身份必须为唯一正整数');if(typeof v.label!=='string'||!v.label.trim()||v.label.length>16||labels.has(v.label))throw Error('顶点标签须非空、唯一且最多16字符');ids.add(v.id);labels.add(v.label);}const seen=new Set();for(const e of g.edges){if(!ids.has(e.u)||!ids.has(e.v))throw Error('边包含不存在的端点');if(e.u===e.v)throw Error('简单图拒绝自环');if(!Number.isInteger(e.w)||Math.abs(e.w)>1000000||(!g.weighted&&e.w!==1))throw Error('权值须为绝对值≤10^6整数；无权边必须为1');const key=g.directed?`${e.u},${e.v}`:[e.u,e.v].sort((a,b)=>a-b).join(',');if(seen.has(key))throw Error('简单图拒绝重边（无向反向边亦重复）');seen.add(key);}return g;}
function storage(g){g=validate(g);const n=g.vertices.length,index=new Map(g.vertices.map((v,i)=>[v.id,i])),matrix=Array.from({length:n},()=>Array(n).fill(null)),list=Array.from({length:n},()=>[]);for(const e of g.edges){const u=index.get(e.u),v=index.get(e.v);matrix[u][v]=e.w;if(!g.directed)matrix[v][u]=e.w;}matrix.forEach((row,i)=>row.forEach((w,j)=>{if(w!==null)list[i].push({to:j,w});}));return {matrix,list};}
function fromStorage(input){if(input.matrix&&input.list)throw Error('矩阵与邻接表只能提交一种');const {vertices,directed,weighted}=input;if(!Array.isArray(vertices)||vertices.length>CAP)throw Error('顶点最多8个');const n=vertices.length;let matrix;if(Array.isArray(input.matrix)){matrix=copy(input.matrix);if(matrix.length!==n||matrix.some(r=>!Array.isArray(r)||r.length!==n))throw Error('矩阵必须为n×n');}else if(Array.isArray(input.list)){if(input.list.length!==n)throw Error('邻接表行数须等于顶点数');matrix=Array.from({length:n},()=>Array(n).fill(null));input.list.forEach((row,u)=>{if(!Array.isArray(row))throw Error('邻接表每行须为数组');for(const e of row){if(!Number.isInteger(e.to)||e.to<0||e.to>=n)throw Error('邻接表终点下标越界');if(matrix[u][e.to]!==null)throw Error('邻接表重复项');if(e.w===null)throw Error('邻接项权值不能为null');matrix[u][e.to]=e.w;}});}else throw Error('提供matrix或list');const edges=[];for(let u=0;u<n;u++)for(let v=0;v<n;v++){const w=matrix[u][v];if(u===v&&w!==null)throw Error('存储对角线须为null，简单图拒绝自环');if(!directed&&w!==matrix[v][u])throw Error('无向存储须双向对称，包括权值');if(w!==null&&(directed||u<v))edges.push({u:vertices[u].id,v:vertices[v].id,w});}return validate({vertices,directed,weighted,edges,nextId:input.nextId});}
function edit(input,action){const g=validate(input);if(action.type==='addVertex'){const id=Math.max(g.nextId||1,...g.vertices.map(v=>v.id+1));g.vertices.push({id,label:action.label});g.nextId=id+1;}else if(action.type==='deleteVertex'){if(!g.vertices.some(v=>v.id===action.id))throw Error('顶点不存在');g.nextId=Math.max(g.nextId||1,...g.vertices.map(v=>v.id+1));g.vertices=g.vertices.filter(v=>v.id!==action.id);g.edges=g.edges.filter(e=>e.u!==action.id&&e.v!==action.id);}else {const matches=e=>e.u===action.u&&e.v===action.v||(!g.directed&&e.v===action.u&&e.u===action.v),k=g.edges.findIndex(matches);if(action.type==='addEdge'){g.edges.push({u:action.u,v:action.v,w:action.w});}else if(k<0)throw Error('边不存在');else if(action.type==='deleteEdge')g.edges.splice(k,1);else if(action.type==='weight')g.edges[k].w=action.w;else throw Error('未知编辑');}return validate(g);}
const A=(x,e,n='',kind='write')=>({t:'set',x,e,n,kind}), I=(e,y,z=[])=>({t:'if',e,y,z}), W=(e,b)=>({t:'while',e,b}), C=(fn,args=[],x=null)=>({t:'call',fn,args,x}), R=(e='0')=>({t:'return',e});
const F={};function def(name,params,locals,body){F[name]={name,params,locals,body,type:name==='Find'?'int64_t':'void'};}
const scan=(body)=>[A('v','0'),W('v<n',[A('checks','checks+1','检查矩阵中的一个候选邻接位置','check'),...body,A('v','v+1')])];
def('Discover',['u'],[],[A('visited[u]','1','首次发现，标记visited','discover'),A('out[oc]','u','实际访问：写入输出序列','visit'),A('oc','oc+1'),R()]);
def('DFS',['u'],['v'],[C('Discover',['u']),...scan([I('has[u][v] && !visited[v]',[A('parent[v]','u'),A('level[v]','level[u]+1'),A('component[v]','components'),C('DFS',['v'])])]),A('finished[u]','1','完成该顶点所有邻接点的处理','finish'),R()]);
def('IterDFS',['root'],['u','v'],[C('Discover',['root']),A('stack[sp]','root','加入显式调用帧','push'),A('cursor[sp]','0'),A('sp','sp+1'),W('sp>0',[A('u','stack[sp-1]'),I('cursor[sp-1]>=n',[A('finished[u]','1','完成处理','finish'),A('sp','sp-1','弹出完成的帧','pop')],[A('v','cursor[sp-1]'),A('cursor[sp-1]','v+1'),A('checks','checks+1','检查候选邻接位置','check'),I('has[u][v] && !visited[v]',[A('parent[v]','u'),A('level[v]','level[u]+1'),A('component[v]','components'),C('Discover',['v']),A('stack[sp]','v','加入显式调用帧','push'),A('cursor[sp]','0'),A('sp','sp+1')])])]),R()]);
def('BFS',['root'],['u','v'],[A('qh','0'),A('qt','0'),A('visited[root]','1','首次发现即标记，避免重复入队','discover'),A('queue[qt]','root','加入队列','enqueue'),A('qt','qt+1'),A('enqueues','enqueues+1'),W('qh<qt',[A('u','queue[qh]','取队头','dequeue'),A('qh','qh+1'),A('out[oc]','u','出队后实际访问','visit'),A('oc','oc+1'),...scan([I('has[u][v] && !visited[v]',[A('visited[v]','1','首次发现即标记','discover'),A('parent[v]','u'),A('level[v]','level[u]+1'),A('dist[v]','level[v]','最少边数距离','distance'),A('component[v]','components'),A('queue[qt]','v','加入队列','enqueue'),A('qt','qt+1'),A('enqueues','enqueues+1')])]),A('finished[u]','1','完成处理','finish')]),R()]);
for(const [name,fn] of [['TraverseDFS','DFS'],['TraverseIter','IterDFS'],['TraverseBFS','BFS']])def(name,[],['r','u'],[A('r','0'),W('r<n',[A('u','(start+r)%n'),I('(whole || r==0) && !visited[u]',[A('components','components+1'),A('component[u]','components'),A('level[u]','0'),A('dist[u]','0'),C(fn,['u'])]),A('r','r+1')]),R()]);
def('PrimPart',['root'],['u','v','best'],[A('key[root]','0'),W('1',[A('best','-1'),A('v','0'),W('v<n',[I('!settled[v] && key[v]<INF',[I('best<0 || key[v]<key[best]',[A('best','v')])]),A('v','v+1')]),I('best<0',[R()]),A('u','best'),A('settled[u]','1','加入生成森林顶点集合','accept'),A('component[u]','components'),I('parent[u]>=0',[A('chosen[parent[u]][u]','1','接受连接边','accept'),A('chosen[u][parent[u]]','1'),A('total','total+key[u]'),A('ec','ec+1')]),...scan([I('has[u][v] && !settled[v] && weight[u][v]<key[v]',[A('key[v]','weight[u][v]','严格更小才更新连接代价','relax'),A('parent[v]','u')])])]),R()]);
def('Prim',[],['r','u'],[A('r','0'),W('r<n',[A('u','(start+r)%n'),I('!settled[u]',[A('components','components+1'),C('PrimPart',['u'])]),A('r','r+1')]),R()]);
def('Find',['u'],[],[W('dsu[u]!=u',[A('u','dsu[u]','沿父数组找代表元')]),R('u')]);
def('Kruskal',[],['e','u','v','a','b'],[A('components','n'),A('e','0'),W('e<m',[A('candidate','e','取排序后的候选边','candidate'),A('u','eu[e]'),A('v','ev[e]'),A('checks','checks+1','检查一条逻辑边','check'),C('Find',['u'],'a'),C('Find',['v'],'b'),I('a!=b',[A('dsu[b]','a','代表元不同，合并集合','accept'),A('chosen[u][v]','1','接受边：不会构成回路','accept'),A('chosen[v][u]','1'),A('ec','ec+1'),A('total','total+ew[e]'),A('components','components-1')],[A('rejected','rejected+1','代表元相同，拒绝成环边','reject')]),A('e','e+1')]),R()]);
def('Dijkstra',[],['r','u','v','best'],[A('dist[start]','0'),A('r','0'),W('r<n',[A('best','-1'),A('v','0'),W('v<n',[I('!settled[v] && dist[v]<INF',[I('best<0 || dist[v]<dist[best]',[A('best','v')])]),A('v','v+1')]),I('best<0',[R()]),A('u','best'),A('settled[u]','1','当前最小有限距离已确定','settle'),...scan([I('has[u][v] && !settled[v]',[A('relaxations','relaxations+1','一次实际松弛尝试','check'),A('candidateDist','dist[u]+weight[u][v]'),I('candidateDist<dist[v]',[A('dist[v]','candidateDist','松弛成功','relax'),A('parent[v]','u'),A('updates','updates+1')])])]),A('r','r+1')]),R()]);
def('Floyd',[],['i','j','k'],[A('i','0'),W('i<n',[A('j','0'),W('j<n',[I('i==j',[A('distance[i][j]','0'),A('next[i][j]','i')],[I('has[i][j]',[A('distance[i][j]','weight[i][j]'),A('next[i][j]','j')])]),A('j','j+1')]),A('i','i+1')]),A('k','0'),W('k<n',[A('i','0'),W('i<n',[A('j','0'),W('j<n',[A('checks','checks+1','检查(i,k,j)三元组','check'),I('distance[i][k]<INF && distance[k][j]<INF',[A('relaxations','relaxations+1'),A('viaLeft','distance[i][k]','读取i到k的有限距离'),A('viaRight','distance[k][j]','读取k到j的有限距离'),A('oldDistance','distance[i][j]','保存本次比较前的原距离'),A('candidateDist','viaLeft+viaRight','比较经由k与原距离'),I('candidateDist<distance[i][j]',[A('distance[i][j]','candidateDist','经由k严格改善','relax'),A('next[i][j]','next[i][k]','恢复路径的第一跳同步更新'),A('updates','updates+1')])]),A('j','j+1')]),A('i','i+1')]),A('k','k+1')]),A('k','0'),W('k<n',[I('distance[k][k]<0',[A('negative','1','识别负环','negative'),A('i','0'),W('i<n',[A('j','0'),W('j<n',[I('distance[i][k]<INF && distance[k][j]<INF',[A('affected[i][j]','1','该点对可经负环，不存在有限最短路','negative')]),A('j','j+1')]),A('i','i+1')])]),A('k','k+1')]),R()]);
def('Kahn',[],['u','v','r','best'],[A('u','0'),W('u<n',[...scan([I('has[u][v]',[A('indegree[v]','indegree[v]+1','统计入度')])]),A('u','u+1')]),A('r','0'),W('r<n',[A('best','-1'),A('v','0'),W('v<n',[I('!settled[v] && indegree[v]==0 && best<0',[A('best','v','取最小编号零入度顶点','candidate')]),A('v','v+1')]),I('best<0',[A('cycle','1','无零入度候选；余下顶点不全是环上顶点','cycle'),R()]),A('u','best'),A('settled[u]','1'),A('out[oc]','u','输出拓扑顶点','visit'),A('oc','oc+1'),...scan([I('has[u][v]',[A('indegree[v]','indegree[v]-1','移除出边，减少终点入度','indegree')])]),A('r','r+1')]),R()]);
def('CriticalWalk',['u','depth'],['v','sink','j'],[A('path[depth]','u'),A('sink','1'),...scan([I('has[u][v]',[A('sink','0'),I('slack[u][v]==0',[C('CriticalWalk',['v','depth+1'])])])]),I('sink && ve[u]==duration',[I('pathCount<64',[A('j','0'),W('j<=depth',[A('paths[pathCount][j]','path[j]'),A('j','j+1')]),A('pathLength[pathCount]','depth+1'),A('pathCount','pathCount+1','记录一条关键路径','path')],[A('truncated','1','关键路径展示超过64条，已截断')])]),R()]);
def('Critical',[],['r','u','v','source'],[C('Kahn'),I('cycle',[R()]),A('r','0'),W('r<n',[A('u','out[r]'),...scan([I('has[u][v] && ve[u]+weight[u][v]>ve[v]',[A('ve[v]','ve[u]+weight[u][v]','事件最早时间：前驱最大值','relax')])]),I('ve[u]>duration',[A('duration','ve[u]')]),A('r','r+1')]),A('u','0'),W('u<n',[A('vl[u]','duration','所有汇连接统一虚拟汇，最迟时间初值为工期'),A('u','u+1')]),A('r','n-1'),W('r>=0',[A('u','out[r]'),...scan([I('has[u][v] && vl[v]-weight[u][v]<vl[u]',[A('vl[u]','vl[v]-weight[u][v]','逆拓扑取后继允许的最早截止')])]),A('r','r-1')]),A('u','0'),W('u<n',[...scan([I('has[u][v]',[A('earliest[u][v]','ve[u]','活动最早开始'),A('latest[u][v]','vl[v]-weight[u][v]','活动最迟开始'),A('slack[u][v]','latest[u][v]-earliest[u][v]','活动时间余量'),I('slack[u][v]==0',[A('chosen[u][v]','1','零余量：关键活动','accept')])])]),A('u','u+1')]),A('u','0'),W('u<n',[A('source','1'),A('v','0'),W('v<n',[I('has[v][u]',[A('source','0')]),A('v','v+1')]),I('source && ve[u]==vl[u]',[C('CriticalWalk',['u','0'])]),A('u','u+1')]),R()]);
const catalog={dfs:{name:'递归 DFS',fn:'TraverseDFS'},iterdfs:{name:'帧式非递归 DFS',fn:'TraverseIter'},bfs:{name:'BFS 遍历',fn:'TraverseBFS'},components:{name:'无向连通分量',fn:'TraverseDFS'},bfsPath:{name:'BFS 最少边数路径',fn:'TraverseBFS'},reachable:{name:'有向可达性',fn:'TraverseBFS'},prim:{name:'Prim 最小生成森林',fn:'Prim'},kruskal:{name:'Kruskal 最小生成森林',fn:'Kruskal'},dijkstra:{name:'Dijkstra 最短路径',fn:'Dijkstra'},floyd:{name:'Floyd 全源最短路径',fn:'Floyd'},topo:{name:'Kahn 拓扑排序',fn:'Kahn'},critical:{name:'AOE 关键路径',fn:'Critical'}};
function cReference(name) {
  return {n:'G.vexnum', m:'G.arcnum', has:'G.has', weight:'G.weight'}[name] ?? name;
}
function cExpression(expression) {
  return expression.replace(/\b(?:n|m|has|weight)\b/g, cReference);
}
function signature(fn) {
  return fn.type + ' ' + fn.name + '(' + (fn.params.map(p => 'int64_t ' + p).join(', ') || 'void') + ')';
}

const source = [];
function render(statements, depth, returnType) {
  const indent = '    '.repeat(depth);
  for (const stmt of statements) {
    stmt.line = source.length + 1;
    if (stmt.t === 'set') {
      source.push(indent + cExpression(stmt.x) + ' = ' + cExpression(stmt.e) + ';');
    } else if (stmt.t === 'return') {
      source.push(indent + (returnType === 'void' ? 'return;' : 'return ' + cExpression(stmt.e) + ';'));
    } else if (stmt.t === 'call') {
      const target = stmt.x ? cExpression(stmt.x) + ' = ' : '';
      source.push(indent + target + stmt.fn + '(' + stmt.args.map(cExpression).join(', ') + ');');
    } else {
      source.push(indent + stmt.t + ' (' + cExpression(stmt.e) + ') {');
      render(stmt.t === 'if' ? stmt.y : stmt.b, depth + 1, returnType);
      if (stmt.z?.length) {
        source.push(indent + '} else {');
        render(stmt.z, depth + 1, returnType);
      }
      source.push(indent + '}');
    }
  }
}
for (const fn of Object.values(F)) {
  fn.start = source.length + 1;
  source.push(signature(fn) + ' {');
  if (fn.locals.length) source.push('    int64_t ' + fn.locals.join(', ') + ';');
  render(fn.body, 1, fn.type);
  source.push('}');
  fn.end = source.length;
}
const vectors=['visited','finished','parent','level','component','settled','key','dist','dsu','indegree','ve','vl','stack','cursor','queue','out','path','pathLength'];const matrices=['has','weight','chosen','distance','next','affected','earliest','latest','slack'];
function initial(g,opt){const n=g.vertices.length,{matrix,list}=storage(g),s={graph:copy(g),matrix,list,n,m:g.edges.length,start:opt.start??0,target:opt.target??Math.max(0,n-1),whole:Number(opt.whole??true),INF,components:0,total:0,ec:0,oc:0,sp:0,qh:0,qt:0,checks:0,relaxations:0,updates:0,enqueues:0,rejected:0,candidate:-1,candidateDist:INF,viaLeft:INF,viaRight:INF,oldDistance:INF,cycle:0,negative:0,duration:0,pathCount:0,truncated:0,frames:[],reads:[],changed:[],access:[],comparison:null};for(const k of vectors)s[k]=Array(k==='pathLength'?64:CAP).fill(['parent','level'].includes(k)?-1:['key','dist'].includes(k)?INF:0);for(let i=0;i<n;i++)s.dsu[i]=i;for(const k of matrices)s[k]=Array.from({length:CAP},()=>Array(CAP).fill(k==='distance'?INF:k==='next'?-1:0));s.paths=Array.from({length:64},()=>Array(CAP).fill(-1));for(let i=0;i<n;i++)for(let j=0;j<n;j++){s.has[i][j]=Number(matrix[i][j]!==null);s.weight[i][j]=matrix[i][j]??0;}const idx=id=>g.vertices.findIndex(v=>v.id===id);const edges=g.edges.map(e=>{let u=idx(e.u),v=idx(e.v);if(!g.directed&&u>v)[u,v]=[v,u];return {u,v,w:e.w};}).sort((a,b)=>a.w-b.w||a.u-b.u||a.v-b.v);s.eu=edges.map(e=>e.u);s.ev=edges.map(e=>e.v);s.ew=edges.map(e=>e.w);return s;}
const compiled=new Map();function calc(e,s,frame){if(!compiled.has(e))compiled.set(e,Function('scope','with(scope){return ('+e+');}'));function observe(a,path){return new Proxy(a,{get:(obj,k)=>{const value=obj[k];if(typeof k==='symbol'||!/^\d+$/.test(k))return value;const ref=path+'['+k+']';if(Array.isArray(value))return observe(value,ref);if(!s.reads.includes(ref))s.reads.push(ref);return value;}});}const env=new Proxy({}, {has:()=>true,get:(_,k)=>{const value=k in frame.vars?frame.vars[k]:s[k];return Array.isArray(value)?observe(value,k):value;}});return compiled.get(e)(env);}
function generate(opt){const operation=opt.operation||'dfs',lesson=catalog[operation];if(!lesson)throw Error('未知图算法');const g=validate(opt.graph),n=g.vertices.length;if(n&&(!Number.isInteger(opt.start??0)||(opt.start??0)<0||(opt.start??0)>=n||!Number.isInteger(opt.target??n-1)||(opt.target??n-1)<0||(opt.target??n-1)>=n))throw Error('起点或终点下标越界');if(['prim','kruskal','components'].includes(operation)&&g.directed)throw Error('本算法仅适用无向图');if(['prim','kruskal'].includes(operation)&&!g.weighted)throw Error('最小生成森林实验要求无向带权图');if(['topo','critical','reachable'].includes(operation)&&!g.directed)throw Error('本算法要求有向图');if(operation==='dijkstra'&&g.edges.some(e=>e.w<0))throw Error('Dijkstra 拒绝负权边');if(operation==='critical'&&(!g.weighted||g.edges.some(e=>e.w<0)))throw Error('AOE活动须为非负整数持续时间的有向带权边');const s=initial(g,opt);if(operation==='components')s.whole=1;if(['reachable','bfsPath'].includes(operation))s.whole=0;const steps=[];
function snap(line,explanation,kind,comparison=null){s.access=[...s.reads,...s.changed];s.line=line;s.explanation=explanation;s.kind=kind;s.comparison=comparison;steps.push(copy(s));if(steps.length>60000)throw Error('演示轨迹超过展示上限');}
function run(name,args){const f=F[name],frame={fn:name,vars:Object.fromEntries([...f.params.map((p,i)=>[p,args[i]]),...f.locals.map(p=>[p,0])])};s.frames.push(frame);function walk(list){for(const a of list){s.reads=[];s.changed=[];s.access=[];if(a.t==='set'){const val=calc(a.e,s,frame);const m=[null,a.x.split('[')[0]],indices=[];let pos=a.x.indexOf('[');while(pos>=0){let end=pos+1,depth=1;while(depth){if(a.x[end]==='[')depth++;if(a.x[end]===']')depth--;end++;}indices.push(calc(a.x.slice(pos+1,end-1),s,frame));pos=a.x.indexOf('[',end);}if(indices.length){let obj=s[m[1]];for(const i of indices.slice(0,-1))obj=obj[i];obj[indices.at(-1)]=val;s.changed=[m[1]+indices.map(i=>'['+i+']').join('')];}else if(m[1] in frame.vars)frame.vars[m[1]]=val;else s[m[1]]=val;s.access=[...s.reads,...s.changed];snap(a.line,a.n||a.x+' ← '+val,a.kind);}else if(a.t==='return'){const value=calc(a.e,s,frame);snap(a.line,f.type==='void'?'返回调用方':'返回 '+value,'return');return {value};}else if(a.t==='call'){const args=a.args.map(e=>calc(e,s,frame));frame.pending={fn:a.fn,args};snap(a.line,'调用 '+a.fn,'call');const value=run(a.fn,args);delete frame.pending;if(a.x)frame.vars[a.x]=value;s.reads=[];s.changed=[];snap(a.line,a.x?a.x+' 接收返回 '+value:'子调用结束','return');}else if(a.t==='if'){const yes=!!calc(a.e,s,frame);s.access=s.reads;snap(a.line,a.e+' → '+yes,'condition',yes);const r=walk(yes?a.y:a.z);if(r)return r;}else {while(true){s.reads=[];const yes=!!calc(a.e,s,frame);s.changed=[];s.access=s.reads;snap(a.line,a.e+' → '+yes,'condition',yes);if(!yes)break;const r=walk(a.b);if(r)return r;}}}}const r=walk(f.body);s.frames.pop();return r?.value??0;}
snap(null,'尚未执行代码','initial');run(lesson.fn,[]);s.done=true;s.reads=[];s.changed=[];snap(null,s.cycle?'无法得到完整拓扑序；未输出顶点可能含环的下游':s.negative?'完成：负环影响点对没有有限最短路':['prim','kruskal'].includes(operation)?`完成：${s.components}个分量，${s.ec}条森林边，总权${s.total}`:'算法完成','done');return {operation,lesson,steps,result:steps.at(-1)};}
function pathResult(trace,start,target){const s=trace.result,n=s.n;if(!n)return {status:'空图',path:[]};if(trace.operation==='floyd'){if(s.affected[start][target])return {status:'无有限最短路（负环影响）',path:[]};if(s.next[start][target]<0)return {status:'不可达',path:[]};let u=start,p=[u];while(u!==target&&p.length<=n){u=s.next[u][target];p.push(u);}if(u!==target)return {status:'路径恢复失败',path:[]};return {status:'可达',path:p,distance:s.distance[start][target]};}if(trace.operation==='reachable')return {status:s.visited[target]?'可达':'不可达',path:recover(s,start,target)};const d=trace.operation==='dijkstra'?s.dist[target]:s.level[target];return d===INF||d<0?{status:'不可达',path:[]}:{status:'可达',path:recover(s,start,target),distance:d};}
function recover(s,a,b){const p=[];let u=b;while(u>=0&&p.length<=s.n){p.push(u);if(u===a)return p.reverse();u=s.parent[u];}return [];}
function declaration() {
  const stateMatrices = matrices.filter(name => name !== 'has' && name !== 'weight');
  return `#include <stdbool.h>
#include <stdint.h>

#define CAP 8
#define INF INT64_C(1000000000000000)

typedef struct {
    int64_t vexnum, arcnum;
    bool has[CAP][CAP];       // 单独记录边的存在性，允许零权边
    int64_t weight[CAP][CAP]; // 仅当 has 为真时，权值才表示一条边
} MGraph;

static MGraph G;
// 图解顶点数 n、逻辑边数 m 分别对应 G.vexnum、G.arcnum。
static int64_t start, target, whole, components, total, ec, oc, sp, qh, qt;
static int64_t checks, relaxations, updates, enqueues, rejected, candidate;
static int64_t candidateDist, viaLeft, viaRight, oldDistance, cycle, negative;
static int64_t duration, pathCount, truncated;
` + vectors.map(name => 'static int64_t ' + name + '[' + (name === 'pathLength' ? '64' : 'CAP') + '];').join('\n') + '\n'
    + stateMatrices.map(name => 'static int64_t ' + name + '[CAP][CAP];').join('\n') + `

static int64_t paths[64][CAP];
static int64_t eu[64], ev[64], ew[64]; // Kruskal 的排序后逻辑边

/* 调用前验证简单图，重置全局算法状态。
   dist/key/distance = INF，parent/level/next = -1，dsu[i] = i；
   其他算法字段清零。有限距离以 int64_t 累加。 */

` + Object.values(F).map(fn => signature(fn) + ';').join('\n') + '\n';
}
function snippet(key){const needed=new Set();function add(name){if(needed.has(name))return;needed.add(name);function walk(list){for(const a of list){if(a.t==='call')add(a.fn);for(const k of ['y','z','b'])if(a[k])walk(a[k]);}}walk(F[name].body);}add(catalog[key].fn);return declaration()+Object.values(F).filter(f=>needed.has(f.name)).map(f=>source.slice(f.start-1,f.end).join('\n')).join('\n');}
return {CAP,INF,validate,storage,fromStorage,edit,generate,catalog,source,functions:F,declaration,cReference,snippet,pathResult,copy,vectors,matrices,initial};
});
