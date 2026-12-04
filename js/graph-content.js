(function(root,factory){const x=factory();if(typeof module==='object')module.exports=x;else root.GraphContent=x;})(this,function(){
const make=(labels,edges,directed=false,weighted=true)=>({directed,weighted,vertices:labels.split('').map((label,i)=>({id:i+1,label})),edges:edges.map(([u,v,w=1])=>({u:u+1,v:v+1,w}))});
const presets={
'零权与等长路径':make('ABCDE',[[0,1,0],[0,2,2],[1,2,2],[1,3,4],[2,3,2],[3,4,1]]),
'空图':make('',[]),'单顶点':make('A',[]),'孤立顶点':make('ABC',[]),
'链状无权图':make('ABCD',[[0,1],[1,2],[2,3]],false,false),
'树形图':make('ABCDE',[[0,1],[0,2],[1,3],[1,4]],false,false),
'带回路图':make('ABCD',[[0,1],[1,2],[2,0],[2,3]],false,false),
'非连通图':make('ABCDEF',[[0,1,2],[1,2,0],[3,4,3]]),
'等权候选':make('ABCD',[[0,1,1],[0,2,1],[1,2,1],[1,3,1],[2,3,1]]),
'DAG':make('ABCDE',[[0,2,2],[1,2,3],[1,3,2],[2,4,2],[3,4,3]],true),
'有向环':make('ABCDE',[[0,2,2],[1,2,3],[2,4,2],[4,0,1],[4,3,1]],true),
'有向负权':make('ABCD',[[0,1,3],[0,2,5],[1,2,-2],[2,3,1]],true),
'负环及影响':make('ABCDE',[[0,1,1],[1,2,-3],[2,1,1],[2,3,2]],true),
'多源多汇 AOE':make('ABCDEF',[[0,2,2],[1,2,2],[2,3,0],[3,4,3],[3,5,3]],true)
};
const concepts=[
['图、弧与度','无向边无方向，度是关联边数，所有顶点度和为2|E|。有向弧u→v使u出度+1、v入度+1，全部入度和与出度和均为|E|。孤立顶点仍属于图。'],
['路径、简单路径、回路','路径是沿边连续行走的顶点序列；简单路径不重复顶点。回路起点与终点相同。顶点到自身的空路径长度0，与是否存在自环无关；本工具拒绝自环。'],
['连通、可达与强弱连通','无向连通分量是极大连通子图。有向可达不必对称；忽略弧方向后连通称弱连通，两两互相可达称强连通。本版逐行实现可达查询，没有实现强连通分量算法。'],
['稀疏、稠密与空间','稀疏与稠密是相对描述，通常比较|E|与|V|²。矩阵Θ(V²)空间，查边O(1)，枚举一顶点邻居Θ(V)；邻接表Θ(V+E)空间（无向边存2项），枚举Θ(deg)。本章算法逐行示例使用矩阵扫描，表用于同步存储对照。'],
['树、森林与最短路径树','生成树连接一个连通无向图的全部顶点且无环。MST最小化所选边总权，最短路径树保持指定源到各点的最短距离，两者目标不同。非连通图只有生成森林，边数V−分量数。'],
['DAG、AOV、AOE','DAG是有向无环图。AOV顶点表示活动、弧表示先后约束；AOE顶点是事件、弧是带持续时间的活动。拓扑序只约束先后，不直接给出工期。'],
['遍历的四个时刻','发现是首次标记，加入栈/队列是保存待处理任务，访问在out写入时发生，完成是所有邻接点检查完毕。BFS发现时标记再入队；visited不同于Dijkstra的settled。非递归DFS保存邻接游标，不能把任意压栈方式等同递归。'],
['距离与数值边界','has表示边是否存在，weight可为0。INF独立表示不可达，仅两段有限时相加。网页最多8顶点，|权|≤10^6，C使用int64_t，JS整数在该限制内精确。Floyd负环影响点对不恢复普通路径。'],
['稳定规则与非唯一解','邻接编号递增；整图从起点开始按循环编号寻找未访根。Prim等代价保留原连接、选最小编号；Kruskal按(权,u,v)排序。距离只在严格变小时改路径。Kahn取最小编号零入度顶点。其他等价树、等长路径和拓扑序也可能正确。'],
['多源多汇的统一工期','AOE等价连接虚拟源S到所有入度0事件、所有出度0事件到虚拟汇T，虚拟活动时长0。ve源=0，工期=max ve；vl全部从工期初始化再逆拓扑求最小。活动e=ve[u]，l=vl[v]−w，余量=l−e。零余量活动是关键活动；S→T路径总长等于工期才是关键路径。'],
['十字链表（仅结构示意）','弧节点：[tail | head | weight | tlink | hlink]；顶点：[firstOut | firstIn]。同一弧节点分别挂到尾顶点的出弧链和头顶点的入弧链。适合同时找入弧与出弧；本版没有逐行增删演示。'],
['邻接多重表（仅结构示意）','无向边节点：[ivex | jvex | ilink | jlink | weight]，两个端点共享同一边节点。每个顶点firstEdge沿本端对应链接遍历。区别于邻接表的一边两项；本版没有逐行维护算法。']
];
const pitfalls=[['无向计数','无向逻辑边1条，矩阵中2格、邻接表2项；度和2E。'],['零权不是无边','不能写weight!=0判断邻接；使用has。对角距离0不代表自环。'],['发现不等于确定最短距离','BFS按层首次发现即可确定最少边数；Dijkstra非负条件下选最小有限候选才确定权距离。'],['非连通遗漏','指定起点只覆盖可达部分；整图遍历需重新选根。MST须报告森林而非整图生成树。'],['MST不等于最短路径树','MST优化所有边总和，不保证从一个源出发距离最小。'],['Dijkstra负权失败','本工具直接拒绝负权，即使某个具体图偶然输出正确也不能证明算法适用。'],['不可达相加','INF不是普通距离；先判断两段可达。负环影响点对没有有限最短距离。'],['拓扑序不唯一','多个零入度候选可产生多个正确顺序。失败后的残余顶点可能包括环的下游。'],['事件、活动、工期','ve/vl是事件时刻，e/l是活动开始时刻，工期是整体完成时间。关键活动可以组成多条关键路径。']];
const raw=[
['无向图5条边的度数和？',['5','10','25'],1,'每条无向边对度和贡献2。'],
['一条无向边在普通邻接表占几项？',['1','2','0'],1,'两个端点各有一项。'],
['权值0表示什么？',['没有边','可以是真实边','一定自环'],1,'边存在性独立于权。'],
['单顶点无自环时自身最短距离？',['不可达','0','1'],1,'空路径长度0。'],
['稀疏图常用节省空间的结构？',['邻接表','必须矩阵','必须十字链表'],0,'邻接表空间Θ(V+E)。'],
['有向u→v增加什么？',['u入度','v入度','v出度'],1,'u出度与v入度各加1。'],
['有向u能到v能推出v能到u吗？',['能','不能','仅当边数偶数'],1,'可达性一般不对称。'],
['BFS何时标记首次发现？',['出队时','入队前','全部访问后'],1,'先标记再入队避免重复。'],
['0邻接1、2，1邻接3，BFS从0的顺序？',['0,1,3,2','0,1,2,3','3,1,2,0'],1,'编号递增、队列先进先出。'],
['上述图DFS从0的顺序？',['0,1,3,2','0,1,2,3','0,2,1,3'],0,'先沿1递归到底。'],
['非连通图完整遍历应如何？',['只从0出发','对未访问点再启动','忽略孤点'],1,'外层选根覆盖每个分量。'],
['6顶点2分量的生成森林边数？',['5','4','6'],1,'V−c=4。'],
['Kruskal何时拒绝候选边？',['端点同集合','权为0','权与上条相同'],0,'同集合加入后成环。'],
['MST与最短路径树目标相同吗？',['相同','不同','仅按名称不同'],1,'前者最小总边权，后者保持源距离。'],
['Dijkstra一般要求？',['边权非负','图必须完全','无零权'],0,'非负保证确定操作正确。'],
['BFS求什么最短路？',['任意权最短','最少边数','最大权'],1,'带权图运行BFS也只统计边数。'],
['Floyd的k表示？',['允许新增的中间点','固定源','边数'],0,'阶段k允许中间点来自0..k。'],
['负环可达的受影响点对？',['有限最短路为0','不存在有限最短路','必须不可达'],1,'反复经过负环可无限减小长度。'],
['INF相加之前应？',['直接加','检查两段有限','改成0'],1,'不可达不是普通数值。'],
['Kahn输出少于V说明？',['一定有环','所有剩余点都在环上','图无边'],0,'环下游也可能被阻塞。'],
['多个零入度顶点说明？',['拓扑序可能不唯一','一定有环','不能继续'],0,'不同合法选择可得到不同拓扑序。'],
['AOE边表示？',['事件','活动','顶点下标'],1,'顶点为事件，边为活动。'],
['活动u→v时长w，最迟开始？',['vl[v]−w','ve[v]+w','vl[u]+w'],0,'须在终点最迟事件前完成。'],
['关键活动余量？',['0','一定1','一定负数'],0,'l−e=0。'],
['多源多汇工期应？',['各汇时间之和','统一虚拟源汇下最大完成时间','只看编号最后顶点'],1,'允许各源同时开始，项目在全部汇完成后结束。'],
['改动非关键活动持续时间一定不改工期？',['一定','不一定','总会减小'],1,'超过余量后可能改变工期与关键路径。']
];
const quizzes=raw.map(([question,choices,answer,explanation],id)=>({id,question,choices,answer,explanation}));return {presets,concepts,pitfalls,quizzes};});

if (typeof window !== 'undefined') (() => {
  const route={directed:false,weighted:true,vertices:['A','B','C'].map((label,i)=>({id:i+1,label})),
    edges:[{u:1,v:2,w:5},{u:1,v:3,w:1},{u:3,v:2,w:1}]};
  const split={...route,edges:[{u:1,v:2,w:2},{u:1,v:3,w:2},{u:3,v:2,w:1}]};
  const presets=GraphContent.presets;
  const example=(name,operation,observe,opts={})=>({name,observe,
    options:{operation,graph:route,start:0,target:1,whole:false,...opts},
    fields:[['graph','图（顶点、边和类型，JSON）'],['start','起点下标'],['target','终点下标']],
    cost:(t,s)=>{
      const name=i=>s.graph.vertices[i]?.label;
      if (['bfsPath','dijkstra','floyd'].includes(operation)) {
        const r=GraphEngine.pathResult(t,s.start,s.target);
        return r.status+(r.path.length?' · '+r.path.map(name).join(' → ')+' · '+(operation==='bfsPath'?'边数 ':'总权 ')+r.distance:'')+
          '。本页使用矩阵扫描，BFS 和 Dijkstra 在全图规模下最坏 O(V²)，Floyd 为 O(V³)。';
      }
      if (['prim','kruskal'].includes(operation)) return '生成森林总权 '+s.total+'。逐边核对所选边，孤立顶点也属于森林。';
      return '检查 '+s.checks+' 次，入队 '+s.enqueues+' 次。'+
        (operation==='critical'&&!s.cycle?'工期 '+s.duration+'，已保存关键路径 '+s.pathCount+' 条'+(s.truncated?'（已截断）':'')+'。':'');
    }});
  GraphContent.guide={
    title:'图 · 同一张路线图，三种目标',
    sections:[
      ['先问最少什么','从 A 去 B。直达用一段、收费 5，经 C 用两段、总收费 2。如果问题换成铺设能连接所有站点的道路，又要优化什么？',
       [['路线图',['A —5— B','A —1— C','C —1— B']]]],
      ['对照边与两种存储','顶点位置只是布局。无向边在邻接矩阵中双向出现，任务依赖弧有方向。has=0 表示无边；has=1 且 weight=0 是零权边。距离对角 0 表示空路径。'],
      ['任务决定算法和代价','最少边数可用 BFS；非负权单源最短路可用 Dijkstra。当前 C 程序逐行扫描矩阵，完整 BFS 最坏 O(V²)，邻接表版本遍历可达部分的总代价至多 O(V+E)。矩阵版 Dijkstra 还线性选择候选，最坏 O(V²)。'],
      ['比较发现、选点和松弛','对同一输入和端点，分别从 A 找 B。观察 BFS 的发现时刻与队列，再观察 Dijkstra 哪个点先确定、B 的暂定距离如何由 5 降到 2。'],
      ['根据输出目标选方法','点对最短路、最小生成森林、拓扑顺序、AOE 关键路径回答不同问题。下方第二张三角图案例更换权值后，可以比较最短路径树与最小生成树的不同边集。']
    ],
    prediction:[['最少边数与最低总权会选同一路线吗？',['都会直达','直达边少，经 C 更便宜'],1,'BFS 按边数扩展，Dijkstra 累加非负边权。']],
    transfer:[
      ['每段接驳代价相同，问最少经过几段。',['BFS','Prim'],0,'只需按边数扩展，生成森林优化的是另一种目标。'],
      ['所有城市都要以尽量低的总造价连通，输入可能不连通。',['Dijkstra','最小生成森林'],1,'在每个连通分量内选择生成树，最小化所选边的总权。'],
      ['非负时长且无环的任务网，问总工期及无余量活动。',['拓扑顺序','AOE 关键路径'],1,'拓扑顺序用于计算最早／最迟时刻；余量和工期需要时长。'],
      ['有向依赖只要求给出一种可行顺序。',['Kahn','Floyd'],0,'不断取零入度顶点，剩余顶点说明有环阻塞。'],
      ['不同路段收费且都非负，从一个出发点问最低费用。',['BFS','Dijkstra'],1,'按总权确定距离。含负边时须重新选算法。']
    ],
    cases:[
      {...example('BFS · 最少边数','bfsPath','观察 B 首次发现时的距离 1。'),id:'unweighted-route'},
      example('Dijkstra · 最小总权','dijkstra','依次观察 A、C、B 确定，B 的距离改写为 2。'),
      example('DFS · 递归帧','dfs','对照 BFS，观察先深入后回退。'),
      example('Prim · 非连通森林','prim','观察分量之间如何重新开启，零权是一条真实边。',{graph:presets['非连通图']}),
      example('Kruskal · 与 Prim 同图','kruskal','按权值取候选，找出连接不同集合的边。',{graph:presets['非连通图']}),
      example('Floyd · 负环影响点对','floyd','从 A 到 D 可经过负环，无法恢复有限最短路。',{graph:presets['负环及影响'],target:3}),
      example('Kahn · 残余含环下游','topo','看出残余包含被环阻塞的后续顶点。',{graph:presets['有向环']}),
      example('AOE · 多源多汇','critical','所有源从 0 开始，共用全局工期，先算余量再列路径。',{graph:presets['多源多汇 AOE']}),
      {...example('Dijkstra · 拒绝负权','dijkstra','负权输入会报错，上一条轨迹保留；可先把负边改成非负。',{graph:presets['有向负权']}),rejected:true},
      example('孤立顶点 · 不可达','bfsPath','B 未发现，不能恢复路径。',{graph:presets['孤立顶点']}),
      example('最短路径树 · 第二张图','dijkstra','从 A 到 B 和 C 分别选择权 2 的直达边。',{graph:split}),
      {...example('最小生成树 · 第二张图','kruskal','先选择 B–C，再连接 A。边集与最短路径树不同。',{graph:split}),id:'mst'}
    ],
    decorate({diagram},model) {
      const g=presets['零权与等长路径'],s=GraphEngine.storage(g);
      model.innerHTML='<label>选择顶点<select id="cg-model-vertex"></select></label>'+
        '<h4>点选一条边</h4><div class="cg-choices" id="cg-model-edges"></div>'+
        '<h4 id="cg-model-matrix-title"></h4><div class="cg-choices" id="cg-model-matrix"></div>'+
        '<p id="cg-model-edge-status" aria-live="polite"></p><div class="cg-visual"></div>';
      const select=model.querySelector('select'), display=model.querySelector('.cg-visual');
      const matrix=model.querySelector('#cg-model-matrix'), edges=model.querySelector('#cg-model-edges');
      const title=model.querySelector('#cg-model-matrix-title'), status=model.querySelector('#cg-model-edge-status');
      const label=i=>g.vertices[i].label;
      let u=0, v=1;
      function button(group,text,click) {
        const b=document.createElement('button');
        b.type='button'; b.textContent=text; b.onclick=click; group.append(b);
        return b;
      }
      const cells=g.vertices.map(({label},i)=>{
        select.add(new Option(label,i));
        return button(matrix,label,()=>{v=i;update();});
      });
      const edgeButtons=g.edges.map(edge=>{
        const a=g.vertices.findIndex(x=>x.id===edge.u), b=g.vertices.findIndex(x=>x.id===edge.v);
        return {a,b,control:button(edges,label(a)+' — '+label(b)+'（权 '+edge.w+'）',()=>{u=a;v=b;update();})};
      });
      function update(){
        select.value=u;
        title.textContent='邻接矩阵 · '+label(u)+' 行';
        cells.forEach((b,i)=>{
          b.textContent=label(i)+' · '+(s.matrix[u][i]??'无边');
          b.setAttribute('aria-pressed',String(i===v));
        });
        edgeButtons.forEach(({a,b,control})=>control.setAttribute('aria-pressed',String(a===u&&b===v||a===v&&b===u)));
        const weight=s.matrix[u][v];
        status.textContent=label(u)+' → '+label(v)+' · '+(weight===null?'has = 0 · 无边':'has = 1 · weight = '+weight)
          +(u===v?'。顶点到自身的空路径距离为 0。':'');
        display.innerHTML=diagram([['同一顶点的邻接表',s.matrix[u].flatMap((w,i)=>w===null?[]:[label(i)+'（权 '+w+'）'])]]);
      }
      select.onchange=()=>{u=Number(select.value);v=u;update();};
      update();
    },
    observe(t,s) {
      const label=i=>s.graph.vertices[i]?.label??'无';
      const dist=n=>n===GraphEngine.INF?'∞':n;
      const vertices=s.graph.vertices.map((v,i)=>({key:i+' · id='+v.id,value:v.label,
        note:[(t.operation==='dijkstra'?s.settled[i]:s.visited[i])&&'已发现或确定',s.candidate===i&&'候选',s.parent[i]>=0&&('前驱 '+label(s.parent[i]))].filter(Boolean).join(' · ')}));
      const edges=s.graph.edges.map(e=>{const u=s.graph.vertices.findIndex(v=>v.id===e.u),v=s.graph.vertices.findIndex(v=>v.id===e.v);
        return label(u)+(s.graph.directed?' → ':' — ')+label(v)+' · '+e.w;});
      const chosen=s.chosen.slice(0,s.n).flatMap((row,u)=>row.slice(0,s.n).flatMap((v,i)=>v&&(s.graph.directed||u<i)?[label(u)+' → '+label(i)]:[]));
      return {rows:[['顶点',vertices],['真实边',edges],['队列 · 队头到队尾',s.queue?.slice(s.qh,s.qt).map(label)||[]]],
        facts:[['起点／终点',[label(s.start),label(s.target)]],['发现标志',s.visited.slice(0,s.n)],['前驱',s.parent.slice(0,s.n).map(label)],
          ['边数距离',s.level.slice(0,s.n)],['权值距离',s.dist.slice(0,s.n).map(dist)],['已选边',chosen],['输出顺序',s.out.slice(0,s.oc).map(label)],
          ['条件／候选比较',s.comparison],['调用帧',s.frames.map(f=>[f.name,f.vars])],['读／写',[s.reads,s.changed]],['松弛／距离更新／入队',[s.relaxations,s.updates,s.enqueues]],
          ['入度／残余',t.operation==='topo'?[s.indegree?.slice(0,s.n),s.indegree.slice(0,s.n).flatMap((d,i)=>d>0?[label(i)]:[])]:undefined],
          ['最早／最晚／工期',t.operation==='critical'?[s.ve.slice(0,s.n),s.vl.slice(0,s.n),s.duration]:undefined],
          ['边的余量',t.operation==='critical'?s.graph.edges.map(e=>{
            const u=s.graph.vertices.findIndex(v=>v.id===e.u),v=s.graph.vertices.findIndex(v=>v.id===e.v);return [label(u)+' → '+label(v),s.slack[u][v]];
          }):undefined],['关键路径',t.operation==='critical'?s.paths.slice(0,s.pathCount).map((p,i)=>p.slice(0,s.pathLength[i]).map(label)):undefined],
          ['起点的距离／负环影响',t.operation==='floyd'?[s.distance[s.start]?.slice(0,s.n).map(dist),s.affected[s.start]?.slice(0,s.n)]:undefined]]};
    },
    links:[['最少边数轨迹',{case:0}],['同一起点做 BFS / Dijkstra 对照',{case:0,view:'compare',group:'bfsPath,dijkstra'}],
      ['Prim 与 Kruskal',{case:3}],['Floyd 负环',{case:5}],['Kahn 残余',{case:6}],['AOE 工期',{case:7}],
      ['最短路径树与生成树不同',{case:10,view:'compare',group:'prim,dijkstra'}]]
  };
})();
