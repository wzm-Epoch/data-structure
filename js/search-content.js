(function(g,f){if(typeof module==='object')module.exports=f();else g.SearchContent=f();})(globalThis,function(){
const conventions={
array:'位置从1起，内部下标0起；失败返回0。普通折半闭区间[low,high]，边界查找半开[low,high)。重复值保留；普通折半只保证某个匹配。分块验证max(前块)≤min(后块)。',
bst:'唯一关键字集合。空树高度0、叶子1。查找失败NULL。双孩子删除复制后继关键字，目标节点身份保留，最终释放后继。前驱/后继观察需选择存在的关键字。',
avl:'唯一集合；空高0、叶高1，BF=左高−右高。删除后沿全部返回路径检查，孩子BF=0也可能触发单旋。每条链接与高度更新独立保存。',
rb:'用NULL统一表示黑色NIL叶；Color(NULL)=黑，Left/Right(NULL)=NULL。NIL没有数据、不分配、不释放；根parent=NULL。黑高计入当前黑节点及终点NIL，BH(NIL)=1。额外黑仅是解释状态。删除使用后继移植，最终释放目标z，按y原颜色决定修复；x=NIL时另传xp。',
btree:'m阶：最多m−1键、m孩子；非根至少ceil(m/2)−1键；内根至少2孩子，非空叶根至少1键。溢出m键后分裂，下溢后自底向上借/并。偶数m=2t对应最小度数t；奇数阶不能直接混用。',
bplus:'内节点最多m孩子、m−1分隔键，非根至少ceil(m/2)孩子。叶容量m−1，非根叶至少ceil((m−1)/2)键；内键=右侧子树最小值，等值向右。所有数据只在叶，next/prev为叶链。叶分裂复制分隔键，不移除叶中数据。',
linear:'h(k)=规范化余数，位置=(h+i)%M，i=0..M−1；EMPTY从未使用、FULL占用、DELETED墓碑。删除保留探测链；插入记住首墓碑，但先继续检查重复。查找返回槽号+1，失败0。',
quadratic:'h(k)=规范化余数，位置=(h+i²)%M，i=0..M−1。素数M下平方余数仅覆盖(M+1)/2个不同偏移，不保证到达所有槽。重复访问也计探测，有限结束；区分表满与可用槽不在探测序列。',
double:'h(k)=规范化余数，d=1+规范化余数(k,M−1)，位置=(h+i·d)%M。这里M固定为素数，1≤d<M，故gcd(d,M)=1，探测可遍历全表。',
chain:'h(k)=规范化余数；每桶独立单链，头指针不是数据头节点。查找失败NULL。头插、摘链、释放分别记录；桶访问计探测，链内进入计节点访问。'
};
const concepts=[
['接口与身份','静态数组失败0，指针失败NULL；开放定址返回槽号+1。身份N与关键字分离，复制数据、移动节点、释放节点是不同动作。数组允许重复，树和散列重复插入返回已存在。'],
['折半为何能排除一半','闭区间中A[mid]<key时，所有≤mid位置都≤A[mid]，可以令low=mid+1。A[mid]>key时high=mid−1。low>high时区间为空。前提是非降序；这里绝不偷偷排序。'],
['四种边界','lower_bound找首个≥，upper_bound找首个>，都用[low,high)。首等于再核验lower_bound处值；末等于核验upper_bound−1。边界n可作插入点，但不是实际元素。'],
['哨兵的真实空间','本实现复制n个输入到n+1格工作数组，最后一格存目标；原数组不变，额外空间O(n)。失败时还要比较哨兵一次；减少边界检查不等于减少关键字比较。复制预处理单独展示。'],
['分块的合法条件','块内可无序，相邻块必须max(前)≤min(后)。最大值递增还不够。两种索引方法都定位第一个max≥key的块，再块内顺序搜索。比较分别计入索引和块内。'],
['BST的形状','同一集合的不同插入顺序可形成不同高度。BST查找O(h)，最坏退化为O(n)；并非所有二叉查找树都保证O(log n)。中序严格递增是集合模型的必要检查。'],
['AVL的返回路径','递归返回接回子树根，再更新高度。LL右旋、RR左旋、LR先左再右、RL先右再左。删除可连续多层修复；失衡节点孩子BF为0时不能照搬插入判型。'],
['红黑修复','插入关注父祖叔；删除关注被摘出位置的原颜色、替代x及其父xp、兄弟和近远孩子。红兄弟先转为黑兄弟情况；黑兄弟双黑孩子可能把额外黑向上传递。镜像分支均有代码。'],
['旋转与临时结构','旋转保持中序集合，改的是链接。逐句中可能暂时断开子树，观察分配池可以找到临时节点。稳定性质在操作完成后验证；不能让一个完整旋转遮住指针赋值顺序。'],
['B与B+的区别','B树关键字可存内部节点，分裂提升并从孩子移除。B+数据只在叶，叶分裂向父复制右叶最小值；内部分隔键仅导航。等值方向和阶数定义必须配套。'],
['奇数阶B树','按m阶容量，插入溢出后分裂。删除先形成下溢，再借或合并：下溢节点少一键，合并才不会在奇数阶超容量。根收缩单独处理。'],
['B+范围','先按分隔键定位起始叶，再沿next逐叶扫描；不从根反复遍历。删除子树最小键即使不下溢，也必须更新相关父分隔。'],
['散列删除与覆盖','墓碑表示曾占用，查找必须继续。插入若先见墓碑也不能立刻写入，否则可能制造重复。二次探测的有限失败不必等于全表满。负键用规范化余数。'],
['计数与ASL','一次Cmp调用计一次关键字比较；整数边界、颜色和指针判断不计。节点进入允许重复计，探测与节点访问分开。ASL是指定查询分布下的加权平均，空成功组或失败组为不适用。'],
['复杂度成立条件','有序随机访问数组的折半O(log n)；AVL/红黑在性质成立时高O(log n)。散列表期望O(1)依赖散列分布、负载及冲突策略，最坏O(n)。m固定时B/B+树高O(log n)；本实现分隔维护沿路径额外求子树最小值，更新上界可达O(h²m)，不等同优化的磁盘实现。'],
['资源与预处理','初始化输入结构不计入本次查询。B/B+插入预留8节点（最多32数据键足够），失败逐句释放预留，原树不变；多余预留在完成后释放。已释放字段不再可读。网页快照开销不计为C算法空间。']
];
const pitfalls=[['闭区间与半开','闭区间high=mid−1；半开high=mid。不可只更改循环条件而保留另一种更新公式。'],['无序输入','折半拒绝无序；显式排序后返回位置属于新数组。分块也必须检查块间完整值域。'],['复制不是交换','BST双孩子删除仅覆盖目标关键字，目标身份不变；后继被摘除。红黑实现用后继节点移植，二者不要混为同一种过程。'],['孩子BF为零','AVL删除时会出现，单旋之后可能停止树高下降；本实现仍沿路径正确检查高度。'],['NIL不是普通节点','不能读取NIL关键字或永久涂成第三种颜色。Color/Left/Right安全读取空叶，xp单独保存修复父信息。'],['父分隔不是数据副本集合','B+内部重复出现的数据键不增加集合大小；删除最小键后要更新导航信息。'],['二次探测失败','有空格仍可能失败，原因是覆盖范围。线性/双重方案与其探测公式不同。'],['墓碑与已存在','先见墓碑后仍可能遇到同一关键字；确认不存在才能复用。'],['ASL的条件概率','分别计算成功与失败样本组的平均；没有该类样本时不适用。理论等概率模型不代表真实查询分布。']];
const presets=[
['重复边界',{operation:'firstEqual',values:[-3,0,2,2,2,7,9],key:2}],['空表',{operation:'binary',values:[],key:0}],['单元素未命中',{operation:'sentinel',values:[5],key:6}],['首位命中',{operation:'sequential',values:[2,4,6,8],key:2}],['尾位命中',{operation:'sequential',values:[2,4,6,8],key:8}],['分块块内无序',{operation:'block',values:[2,1,5,3,9,7],blockSize:2,key:7}],
['BST有序退化',{operation:'bst-find',values:[1,2,3,4,5,6,7,8],key:8}],['BST逆序',{operation:'bst-find',values:[8,7,6,5,4,3,2,1],key:1}],['BST混合插入',{operation:'bst-find',values:[4,2,6,1,3,5,7],key:7}],['BST删除双孩子根',{operation:'bst-delete',values:[8,4,12,2,6,10,14],key:8}],
...[[[3,2],1,'LL'],[[1,2],3,'RR'],[[3,1],2,'LR'],[[1,3],2,'RL']].map(([values,key,n])=>['AVL '+n,{operation:'avl-insert',values,key}]),
['AVL连续删除',{operation:'avl-delete',values:[8,4,12,2,6,10,14,1,3,5,7,9,11,13,15],sequence:[['delete',15],['delete',14],['delete',13],['delete',12],['delete',11],['delete',10],['delete',9]]}],
['红黑插入修复',{operation:'rb-insert',values:[11,2,14,1,7,15,5,8],key:4}],['红黑删除修复',{operation:'rb-delete',values:[7,3,18,10,22,8,11,26],sequence:[['delete',3],['delete',10],['delete',22],['delete',7]]}],
['B树根分裂',{operation:'btree-insert',values:[1,2],key:3,m:3}],['B树借位与根收缩',{operation:'btree-delete',values:[1,2,3,4,5,6,7,8,9],sequence:[['delete',1],['delete',2],['delete',3],['delete',4],['delete',5],['delete',6],['delete',7],['delete',8]],m:3}],
['B+跨叶范围',{operation:'bplus-range',values:[8,1,12,3,9,14,6,0,7,10],a:3,b:12,m:4}],['B+合并叶链',{operation:'bplus-delete',values:[1,2,3,4,5,6,7,8],sequence:[['delete',1],['delete',2],['delete',3],['delete',4],['delete',5]],m:3}],
['散列集中冲突',{operation:'linear-find',values:[-7,0,7,14],key:14,M:7}],['删除后继续查找',{operation:'linear-find',values:[0,7,14],sequence:[['delete',7],['find',14]],M:7}],['墓碑之后检查重复',{operation:'linear-insert',values:[0,7,14],sequence:[['delete',7],['insert',14]],M:7}],['二次覆盖不足',{operation:'quadratic-insert',values:[0,7,14,21],key:28,M:7}],['链地址负键',{operation:'chain-delete',values:[-14,-7,0,7],key:-7,M:7}],['申请失败原树保留',{operation:'btree-insert',values:[1,2,3],key:4,failAt:4,m:3}]
];
const quizzes=[
['数组下标3对应逻辑位置？',['3','4','0'],1,'逻辑位置=下标+1。'],['静态查找失败返回？',['−1','NULL','0'],2,'本章接口固定失败0。'],['普通折半遇重复值保证？',['首个','某个匹配位置','最后一个'],1,'边界要求使用专门入口。'],['闭区间中A[mid]<key更新？',['low=mid','low=mid+1','high=mid−1'],1,'mid及左侧都不可能命中。'],['半开lower_bound中A[mid]≥key更新？',['high=mid','high=mid−1','low=mid+1'],0,'保留mid作为候选边界。'],['空数组闭区间high？',['0','无符号最大值','−1'],2,'采用有符号下标避免无符号减一。'],['本实现哨兵额外空间？',['O(1)','O(n)','O(log n)'],1,'复制n项并增加一格工作数组。'],['只验证块最大值递增足够吗？',['足够','不够','取决于目标是否存在'],1,'还要max(前块)≤min(后块)。'],['BST两孩子复制后继后释放？',['目标节点','后继节点','根'],1,'本实现目标身份保留。'],['有序插入普通BST最坏查找？',['O(1)','O(log n)','O(n)'],2,'树会退化成链。'],['AVL叶子高度？',['0','1','−1'],1,'空0、叶1。'],['AVL平衡因子？',['左高−右高','右高−左高','左右高度之和'],0,'符号决定旋转方向。'],['LR需怎样旋转？',['先右后左','只右','先左子树左旋，再根右旋'],2,'先转成LL，再右旋。'],['AVL删除修复是否只需第一处？',['一定','不一定','从不旋转'],1,'树高可能继续降低而使祖先失衡。'],['红黑NIL颜色？',['红','黑','额外黑第三色'],1,'额外黑仅为修复解释。'],['红黑删除x=NIL如何获得父？',['读取关键字','本实现另传xp','不需要父'],1,'共享空叶不承担唯一父字段。'],['红节点的孩子必须？',['红','黑','任意'],1,'不得连续红节点。'],['本章BH(NIL)？',['0','1','2'],1,'本实现计入终点NIL。'],['5阶B树非根最少键数？',['1','2','3'],1,'ceil(5/2)−1=2。'],['5阶B树最多关键字数？',['4','5','9'],0,'m阶最多m−1键。'],['奇数阶删除为何先下溢后合并？',['为了动画','避免合并两个最小节点时超容量','可以忽略根'],1,'容量上下界必须同时满足。'],['B+所有数据关键字在哪？',['只在内部','只在叶子','只在根'],1,'内部仅导航副本。'],['本实现等于B+分隔键走哪侧？',['左侧','右侧','随机'],1,'分隔键代表右子树最小值。'],['B+叶分裂父键来自？',['复制右叶最小值，叶保留','删除右叶最小值并提升','随机选择'],0,'与B树提升并移除不同。'],['范围查询定位起点后？',['重新遍历整树','沿叶链','排序所有节点'],1,'沿next跨叶扫描。'],['散列遇DELETED查找？',['立即失败','继续探测','删除后续键'],1,'墓碑保留查找路径。'],['先见墓碑后遇相同键插入？',['立即复用墓碑','返回已存在','插入两份'],1,'必须先检查重复。'],['二次探测失败必然表满？',['是','否','只要M是素数就是'],1,'平方余数覆盖有限。'],['双重散列步长需满足？',['等于0','与M互素','大于M'],1,'保证探测周期遍历全表。'],['没有失败查询样本时失败ASL？',['0','不适用','等于成功ASL'],1,'分母概率质量为0，不能当作0。'],['默认样本[1,1,3]的键1概率？',['1/2','2/3','1/3'],1,'列表项等概率，重复代表更高权重。'],['散列期望O(1)是否无条件？',['是','否','只与动画速度有关'],1,'取决于分布、负载和冲突策略；最坏可线性。']
];return {conventions,concepts,pitfalls,presets,quizzes};});

if (typeof window !== 'undefined') (() => {
  const example=(name,operation,observe,opts={})=>({name,observe,id:name==='折半 · 命中'?'binary':undefined,
    options:{operation,values:[2,4,6,8,10,12,14,16],key:14,m:3,M:7,blockSize:3,indexBinary:false,a:3,b:12,failAt:0,sequence:[],...opts},
    fields:[['values','关键字数组（JSON）'],['key','目标关键字'],...(opts.sequence?[['sequence','增删查序列（JSON）']]:[])],
    cost:(t,s)=>'返回 '+s.result+' · 关键字比较 '+s.comparisons+' 次，节点进入 '+s.visits+' 次，槽探测 '+s.probes+
      ' 次，单旋 '+s.rotations+' 次。'+(t.operation==='binary'?' 有序数组折半最坏 O(log n)。':t.operation==='sequential'?' 顺序查找最坏 O(n)。':'')});
  const preset=(name,observe)=>{
    const o=SearchContent.presets.find(([label])=>label===name)[1];
    return example(name,o.operation,observe,o);
  };
  SearchContent.guide={
    title:'查找 · 一次比较排除多少候选',
    sections:[
      ['按书号查一本，还是查一段','书号有序时，可以找 14 号，也可以找一段编号。若书号经常增删，需要同时考虑维护顺序和查找的代价。',
       [['当前书号',[2,4,6,8,10,12,14,16]]]],
      ['用组织结构保留可利用的信息','无序数组只能逐项查值；有序数组可排除半区。平衡树沿有序分支走，散列表按散列映射与探测规则找槽。按值查找返回位置或节点，顺序表按下标访问则已经给出位置。',
       [['是否能排除更多候选',['数组顺序 → 半区','树分隔键 → 子树','散列规则 → 探测路径']]]],
      ['从中点排除不可能的半区','折半依赖单调次序。闭区间 A[mid]<key 时，把 low 改为 mid+1；A[mid]>key 时，把 high 改为 mid−1。AVL 等树额外维护高度或平衡性质，散列的探测代价依赖分布、负载和冲突策略。'],
      ['让顺序与折半查同一目标','比较同一有序表中查 14 的比较次数，观察 low、high、mid 与排除段。重复键的首末位置需要专门的边界算法。'],
      ['按查询和维护条件选结构','ASL 按有限样本列表项等概率，成功与失败分别除以各自组的概率质量。没有某组样本时，该组平均值不适用。']
    ],
    prediction:[['A[mid] 小于 key，且区间闭合。下一次从哪里开始？',['mid','mid+1','表头'],1,'从最左候选到 mid 都不可能等于 key。']],
    transfer:[
      ['静态有序数组，按值点查。',['折半','逐项顺序查'],0,'有序性支持每轮排除半区。'],
      ['有序集合持续增删，还需要前驱和后继。',['平衡搜索树','只用散列表'],0,'树结构保留次序，平衡约束控制路径长度。'],
      ['要从外部索引连续扫描一段关键字。',['B+ 树叶链','无序散列表'],0,'先定位起点，再沿有序叶链向后扫描。'],
      ['只做精确匹配且负载与分布可控。',['散列表','顺序扫描数组'],0,'良好的冲突控制可使探测次数很小。']
    ],
    cases:[
      example('折半 · 命中','binary','看 key=14 时逐步缩小闭区间。'),
      example('顺序 · 同输入同目标','sequential','比较每一项，不能凭一次比较排除其余候选。'),
      example('折半 · 未命中','binary','观察 low>high 后返回 0。',{key:13}),
      preset('重复边界','找第一项等于 2 的逻辑位置，区别于普通折半。'),
      {...example('折半 · 拒绝无序输入','binary','无序输入会报错，上一条轨迹保留；可把数组改为升序后再应用。',{values:[8,2,6]}),rejected:true},
      preset('空表','初始闭区间右端为 −1。'),
      preset('分块块内无序','检查块与块之间的完整值域，再看块内扫描。'),
      preset('AVL LL','右旋前后核对根和身份，中序键不变。'),
      preset('红黑删除修复','追踪 NIL 的黑色语义与修复所用父节点。'),
      preset('B树根分裂','满根接入新键后提升中间分隔键。'),
      preset('B+跨叶范围','内部分隔等值右行，定位后沿叶链扫描。'),
      preset('删除后继续查找','删除 7 后，查 14 时越过墓碑。')
    ],
    observe(t,s){
      const vars=s.frames.at(-1)?.vars;
      const halfOpen=['firstEqual','lastEqual','firstGE','firstGT'].includes(t.operation);
      const bounded=Number.isInteger(vars?.low)&&Number.isInteger(vars?.high);
      const row=s.kind==='array'?['关键字数组'+(bounded?(halfOpen?' · 半开区间':' · 闭区间'):''),s.A.slice(0,s.n).map((value,i)=>{
        const r=s.reads.includes('A['+i+']');
        const excluded=bounded&&(i<vars.low||i>vars.high||halfOpen&&i===vars.high);
        return {key:i,value,note:[vars?.mid===i&&'mid',vars?.low===i&&'low',vars?.high===i&&'high',excluded&&'区间外',r&&'读'].filter(Boolean).join(' · '),states:[excluded&&'unused',r&&'read'].filter(Boolean)};
      })]:['节点与链接',Object.values(s.nodes).filter(n=>!s.freed.includes(n.id)).map(n=>({key:n.id,value:['btree','bplus'].includes(s.kind)?n.keys.slice(0,n.count):n.key,
        note:['btree','bplus'].includes(s.kind)?'子指针 '+n.child.slice(0,n.count+1).join(', ')+' · next '+n.next:'左 '+n.left+' · 右 '+n.right+' · 高度 '+n.height+(s.kind==='rb'?' · '+(n.color?'红':'黑'):'')}))];
      const hash=['linear','quadratic','double'].includes(s.kind);
      return {rows:[hash?['散列槽',s.states.slice(0,s.M).map((v,i)=>({key:i,value:v===1?s.table[i]:v===2?'墓碑':'空',note:s.slot===i?'当前探测':''}))]:row],
        facts:[['目标',s.key],['当前帧变量',vars],['判断',s.condition],['比较',s.comparison],['读／写',[s.reads,s.changed]],
          ['比较／进入节点／探测',[s.comparisons,s.visits,s.probes]],['输出',s.out.slice(0,s.oc)],
          ['根／单旋／分裂',[s.root,s.rotations,s.splits]],['步骤访问槽',hash?s.probePath:undefined],['返回',s.result]]};
    },
    links:[['同输入比较及 ASL',{case:0,view:'compare',group:'array'}],['分块索引',{case:6}],['AVL 旋转',{case:7}],['红黑修复',{case:8}],['B 树分裂',{case:9}],['B+ 叶链',{case:10}],['探测跳过墓碑',{case:11}]]
  };
})();
