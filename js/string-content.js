(function(root){'use strict';const concepts=[
['串与长度','串是有限字符序列，串长是字符数。空串长度为 0；空格串包含一个或多个空格，长度不为 0。页面以 ␠ 显示一个空格，输入及输出都保留原空格。'],
['主串、子串、模式串','主串是被研究的串；子串是主串中连续的一段字符；模式串是待查找的串。子序列允许不连续，与子串不同。逻辑位置从 1 开始，数组下标从 0 开始，位置 = 下标+1。'],
['相等、位置与字典序','串相等要求长度相同且对应字符都相等。模式匹配返回首字符的逻辑位置，失败为 0。字典序比较先看首个不同字符的 ASCII 编码；一串是另一串前缀时，短串较小。大小写敏感。'],
['显式 length 定长顺序串','SString.ch 有 M 个格子，0≤length≤M，有效字符仅 ch[0..length-1]。可以恰好存 M 个字符，无须留终止符。未用格子不参与操作，清空只改长度，旧值不再是有效字符。'],
['与 C 字符串的区别','本页不依赖 \\0；C 的 strlen、strcmp 等通常依赖结尾空字符且容量还要容纳该终止符，不能直接用在本页 SString 上。本页只接受可打印 ASCII 32–126，不接受中文、制表符、换行或 NUL。'],
['三种存储','定长顺序存储：随机访问 O(1)，容量固定，可能空间不足。堆分配存储：可按需申请/扩容，需处理分配失败和释放，扩容可能复制。链式存储：字符或字符块在节点中，插入可改链接，但定位需遍历且有指针开销；节点不保证连续。后两者首版只作概念介绍。'],
['基本操作与模式匹配','赋值、复制、比较、连接、子串、插入、删除、替换处理串内容；模式匹配解决“在哪里出现”。替换可调用匹配思想，本页采用扫描原串与临时输出，失败不提交。参数均为有效对象且互不别名。'],
['BF 指针变化','BF 以 a 保存当前起点，i 扫主串，j 扫模式。失配时新起点 a+1=旧 i-j+1；再令 i=a、j=0，可能重复读取主串。不是简单 i++、j=0。'],
['next 的含义','next[0]=-1；j>0 时，next[j] 是 P[0..j-1] 的最长相等真前后缀长度。失配 j=next[j]，保留已匹配后缀；i 不回退。有效失配下标 0..m-1，j=-1 仅控制下一步两指针前进，不读取 P[-1]。'],
['构表中的前后缀','构表 i 是待填位置，j 是候选边界长度。比较 P[i] 与 P[j]；相等时各增一再填值；失配沿表回退候选 j。真前缀/后缀不能是整个串。页面展示候选 P[0..j-1] 与 P[i-j..i-1]。'],
['nextval 如何优化','若 P[j] 与 P[next[j]] 相同，当前主串字符既然不等于 P[j]，也一定不等于那个相同字符，可以跳到 nextval[next[j]]。它跳过必败候选，不改变匹配结果；构表本身增加字符比较，小输入总比较数可能更大。'],
['完整匹配与空模式','完整匹配时 j=m，不能读取 P[m]，也不能用未分配的表项。额外的 terminal[m]（页面表中末列）存整个模式的最长真边界，重叠继续令 j=terminal[m]；非重叠令 j=0。BF 则起点加 1 或 m。空模式首个位置为 1，全部匹配为 1..n+1，两种策略相同。空模式直接走边界分支，不访问终端表项。'],
['π 与 next 不混用','若用前缀函数 π，π[q] 描述 P[0..q] 的最长真边界；本页普通 next[j]=π[j-1]（j≥1），next[0]=-1；终端 next[m]=π[m-1]。π 表本身不含 -1 哨兵，nextval 也不是 π。'],
['比较次数与复杂度','只统计 Eq/Cmp 实际比较字符对的次数，短路时未比较不计。构表含 nextval 额外比较，匹配单独统计；条件、整数比较、赋值不计。BF 最坏 O(nm)，KMP 预处理 O(m)、匹配 O(n)，空模式全部输出 O(n)。轨迹保存开销不算算法空间。']
];
const pitfalls=[
['把空格删掉','" " 长度为 1，"" 才是空串。trim 会改变题意，因此这里保留所有输入空格。'],
['位置直接当下标','从位置 p 求 k 个字符，访问 ch[p-1] 到 ch[p+k-2]；零长度不读取字符。p=n+1 仅允许 k=0。'],
['BF 失配后只 i++','主串必须回到旧起点的下一位：a←a+1，i←a，j←0。否则会漏掉重叠候选。'],
['把 -1 当字符位置','next[0]=-1 后，下一次判断 j==-1 短路，不执行字符比较，再分别 i++、j++。'],
['KMP 回退主串','失配先保留 i，只改 j，观察对齐起点 i-j 改变。再比较同一主串字符与新的候选模式字符。'],
['把 nextval 当普通边界','普通 next 表示最长边界；nextval 可能跳过多个相同字符候选。例如 aaaa：next 为 -1,0,1,2；nextval 为 -1,-1,-1,-1。终端边界仍是 3。'],
['匹配完成后无条件置零','aaaa 中查 aa，重叠位置 1,2,3；非重叠为 1,3。完整匹配后用终端边界保留重叠，不能再比较 P[m]。'],
['容量不足截断或部分替换','先检查或写临时 U，失败返回 ERROR 且 S 不变。替换 aa→aaa 时新增字符不在本次再次参与匹配；空模式直接拒绝。']
];
const quizzes=[
['空串与一个空格组成的串相等吗？',['相等','不相等'],1,'长度分别为 0 和 1。'],
['从逻辑位置 3 访问字符，应使用哪个下标？',['3','2','1'],1,'数组下标=位置−1。'],
['长度 n=3，从 p=4 求 k=0 子串是否合法？',['合法，结果为空','非法'],0,'允许在末尾边界作零长度操作。'],
['长度 3，从 p=3 删除 k=2 个字符？',['合法','失败且原串不变'],1,'仅余 1 个字符，范围越界。'],
['BF 在 i=5,j=2 时失配，新起点下标是多少？',['6','4','3'],1,'旧起点 i-j=3，新起点=4。'],
['next[0] 是多少？',['0','1','-1'],2,'-1 是控制哨兵。'],
['P=abab，普通 next[3] 是多少？',['0','1','2'],1,'看已匹配前缀 aba，最长真边界 a 长度为 1。'],
['P=aaaa，nextval[2] 是多少？',['1','0','-1'],2,'候选字符均为 a，跳过重复必败比较。'],
['KMP 失配 j=3,next[3]=1，i=7，下一次字符比较前 i 应为？',['8','5','7'],2,'只改 j；主串指针不回退。'],
['j=-1 时允许读取 P[j] 吗？',['允许','不允许'],1,'先判断哨兵并短路，然后推进 i 与 j。'],
['aaaa 中 aa 的全部重叠位置？',['1,3','1,2,3','0,1,2'],1,'返回逻辑位置，允许共享字符。'],
['aaaa 中 aa 的全部非重叠位置？',['1,3','1,2,3'],0,'每次匹配后越过完整模式。'],
['KMP-nextval 一定比 BF 总字符比较少吗？',['一定','不一定'],1,'预处理有成本，优化也依赖模式字符分布。'],
['nextval 构表额外的字符判断计入哪里？',['匹配次数','预处理次数','不计'],1,'它是实际字符比较，属于预处理。'],
['主串空、模式空，首个匹配位置？',['0','1','-1'],1,'按本章明确约定，空模式匹配首边界 1。'],
['用 X 替换空模式应如何？',['无限插入','拒绝并保持原串','随意选一个结果'],1,'空模式替换没有采用边界插入语义，本页明确拒绝。'],
['容量 3，ab 连接 cd 后结果？',['abc','abcd','失败，仍为 ab'],2,'不静默截断，容量不足返回 ERROR。'],
['显式 length 串恰好存满 M 个字符还需多留一个终止符格吗？',['需要','不需要'],1,'有效范围由 length 定义，不能直接调用依赖 NUL 的函数。'],
['P=abab，完整匹配后的终端边界长度？',['0','2','4'],1,'最长相等真前后缀为 ab，不能用整个模式。'],
['循环条件 i<n 与指针 j=next[j] 是否增加字符比较数？',['增加','不增加'],1,'只有实际字符对比较计数，表访问也不计。']
].map(([q,a,correct,why])=>({q,a,correct,why}));
const presets=[
['普通匹配','ababcabcacbab','abcac'],['首次失配','xbcabc','abc'],['连续回退','ababababac','ababac'],['重复字符','aaaaaaaaab','aaaab'],['周期串','abcabcabcabc','abcabc'],['重叠匹配','aaaaa','aaa'],['空主串','','a'],['空模式','abc',''],['两者都空','',''],['模式更长','ab','abcd'],['空格与标点',' a! a! ','a! '],['首部 / 完整','abc','abc'],['尾部匹配','xxabc','abc'],['完全不匹配','aaaa','b'],['单字符','a','a']
];
root.StringContent={concepts,pitfalls,quizzes,presets};
})(globalThis);

if (typeof window !== 'undefined') (() => {
  const example=(name,operation,observe,opts={})=>({name,observe,
    options:{operation,text:'ABABAC',pattern:'ABAC',replacement:'X',other:'',capacity:16,position:1,length:1,all:true,overlap:true,...opts},
    fields:[['text','主串 S（保留空格）'],['pattern','模式 P'],['capacity','容量'],
      ...(/^(bf|kmp|kmpval)$/.test(operation)?[['all','查找全部位置'],['overlap','计入重叠']]:operation==='replace'?[['replacement','替换串']]:[])],
    cost:(_t,s)=>s.action+'。预处理比较 '+s.vars.pre+' 次，匹配比较 '+s.vars.match+' 次。'+
      (operation==='bf'?' BF 最坏 O(nm)。':/^kmp/.test(operation)?' KMP 构表与匹配合计最坏 O(n+m)。':'')});
  const repeat={text:'AAAAA',pattern:'AAA'};
  StringContent.guide={
    title:'串与模式匹配 · 失配后还能用什么',
    sections:[
      ['找第一处还是所有位置','在 ABABAC 中找 ABAC 的第一处。换成 AAAAA 查 AAA 时，如果要所有命中，你会计入重叠吗？',
        [['原始输入',['S = ABABAC','P = ABAC']],['重叠案例',['AAAAA','AAA']]]],
      ['字符槽、长度和位置','主串与模式使用显式 length 和固定容量。保留空格，本实验接受可打印 ASCII 32–126。字符下标从 0 起，命中位置从 1 起、失败 0。',
        [['S，length=6',['0:A','1:B','2:A','3:B','4:A','5:C']],['P，length=4',['0:A','1:B','2:A','3:C']]]],
      ['用已匹配前后缀减少回退','ABABAC 的前 3 个字符 ABA 与模式的 ABA 匹配。在 i=3、j=3 失配后，ABA 的首尾都含 A，next[3]=1，主串 i 保持 3，模式从 P[1] 接着比较。next[0]=−1 为哨兵，完整匹配后的重叠搜索使用终端边界。'],
      ['用同一输入对照 BF 和 KMP','让两个算法查找全部重叠匹配，核对第一个失配时主串下标的差异。n 是主串长度，m 是模式长度；分别统计构表与匹配。'],
      ['根据复用和重叠选择策略','长文本或模式多次复用时，KMP 的最坏界与可复用前缀表有价值。短输入也可以用容易核对的 BF。是否计入重叠由任务决定。']
    ],
    prediction:[['已经匹配 ABA，随后 B 与 C 失配，KMP 的模式下标从 3 退到？',['0','1','2'],1,'长度为 1 的 A 同时是已匹配片段的真前缀和真后缀。']],
    transfer:[['要查出 AAAAA 中每个 AAA 的起点。',['允许重叠','跳过整个已匹配段'],0,'允许重叠得到位置 1、2、3，非重叠只得到位置 1。'],['一个长模式反复在多份文本中查找，并关注最坏界。',['复用 KMP 的前缀表','每次用 BF'],0,'预处理可以复用，每次匹配最坏线性于主串长度。']],
    cases:[
      example('KMP · ABABAC / ABAC','kmp','观察 i=3、j=3 失配后，i 保持 3、j 改为 1，最终位置 3。'),
      example('BF · 同输入同策略','bf','观察新起点和 i/j 的变化，最终位置也为 3。'),
      example('单独构建 next','buildNext','核对 next[3] 和完整匹配后的终端项。'),
      example('允许重叠 · AAAAA / AAA','kmp','核对 1、2、3。',repeat),
      example('禁止重叠 · AAAAA / AAA','kmp','核对位置 1。',{...repeat,overlap:false}),
      example('nextval 优化匹配','kmpval','模式字符相等时检查优化跳转及单独的预处理比较。',repeat),
      example('空模式查全部','kmp','结果包含全部 n+1 个边界。',{pattern:''}),
      example('空模式仅取首次','bf','首次位置是 1。',{pattern:'',all:false}),
      example('非重叠替换','replace','扫描原串，替代文本不参与再次匹配。',{...repeat,replacement:'X'}),
      example('替换时容量不足','replace','检查返回失败且原串保留。',{text:'AA',pattern:'A',replacement:'XX',capacity:2}),
      example('拒绝空替换模式','replace','检查空模式时提前返回。',{pattern:''})
    ],
    observe(t,s) {
      const row=name=>[name+' · length='+s[name].length,s[name].data.map((c,i)=>{
        const r=s.reads.some(a=>a.name===name&&a.index===i);
        const target=s.changed?.match(/^(\w+)(?:->|\.)data\[([^\]]+)\]$/);
        const written=target?.[2]==='U.length'?s.U.length:Number(target?.[2] in s.vars?s.vars[target[2]]:target?.[2]);
        const w=target?.[1]===name&&written===i;
        const out=i>=s[name].length;
        return {key:i,value:c===' '?'空格':c??'未用',note:[out&&'表外',r&&'读',w&&'写'].filter(Boolean).join(' · '),states:[out&&'unused',r&&'read',w&&'write'].filter(Boolean)};
      })];
      const table=/val/i.test(t.lesson.key)?'nextval':'next';
      return {rows:[row('S'),row('P'),...(t.lesson.key==='replace'?[row('R'),row('U')]:[]),...(/^build|^kmp/.test(t.lesson.key)?[[table,s[table].slice(0,s.P.length+1).map((v,i)=>({key:i,value:v,note:i===s.P.length?'终端边界':''}))]]:[])],
        facts:[['阶段',s.phase],['变量',s.vars],['最近比较',s.comparison],['判断',s.condition],['读取',s.reads],['访问／改写',[s.access,s.changed]],['匹配位置',s.out.slice(0,s.vars.count)],['返回',s.done?s.action:null]]};
    },
    links:[['打开 BF / KMP / nextval 同输入对比',{case:0,view:'compare'}],['比较重叠结果',{case:3}],['替换容量不足',{case:9}]]
  };
})();
