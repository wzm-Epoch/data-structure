(function() {
  'use strict';
  window.StackQueueContent = {
    conventions: {
      arrayStack: 'top 是下一次入栈的数组下标，也等于元素个数。空栈 top == 0；满栈 top == MAXSIZE（正文简记 M）；非空栈顶为 data[top−1]。输入按栈底 → 栈顶排列。',
      linkedStack: '统一带头节点 H；top 固定指向 H，实际栈顶是 top->next。空栈 top->next == NULL。输入按栈顶 → 栈底排列。没有固定容量，malloc 可能失败。',
      circularQueue: 'front 是队头下标；rear 是下一次入队空位。物理容量 MAXQSIZE（正文简记 M），预留一格，有效容量 M−1。空：front == rear；满：(rear+1)%MAXQSIZE == front。输入按队头 → 队尾排列。',
      linkedQueue: 'front 固定指向头节点 H；rear 指向最后数据节点。空队列 front == rear == H。删除最后元素要把 rear 恢复为 H。输入按队头 → 队尾排列。'
    },
    concepts: [
      ['栈：后进先出', '仅允许在栈顶进行插入和删除。最后入栈的元素最先出栈。可用于函数调用、括号匹配与撤销记录；这些应用在本章仅作概念介绍。'],
      ['队列：先进先出', '在队尾入队、在队头出队。先入队的元素先出队。可用于任务缓冲、广度优先搜索；这些应用算法尚未提供逐行演示。'],
      ['top = 0 的顺序栈', '数组下标从 0 开始。top 指向下一空位，不直接指向栈顶元素。入栈先写 data[top] 再 ++top；出栈先读 data[top−1] 再 --top。top == M 时不能访问 data[top]。'],
      ['带头节点的链栈', 'H 不存有效元素，top 指向 H；入栈和出栈都修改 H.next。其他教材也可能采用无头节点链栈，此时 top 直接指向栈顶，空栈 top == NULL；两套约定不能混用。'],
      ['循环队列与预留一格', '队尾下标绕回不表示队列已空。预留一格用于区分空与满，长度为 (rear−front+M)%M。空闲格不是固定的最后一格，它随着 front/rear 变化。'],
      ['链式队列的尾指针', 'rear 使尾部接入节点不必从头遍历。删除唯一数据节点时，先断开 H.next，再将 rear 恢复为 H，最后释放节点。'],
      ['逻辑位置与物理存储', '逻辑序位从 1 开始，数组下标从 0 开始。循环队列的逻辑次序从 front 开始按模 M 前进。链式节点绘图位置不代表相邻内存，next 才决定连接。'],
      ['初始化和错误返回', '初始化仅演示空输入；链式头节点由调用方事先提供。操作对象与输出指针必须有效。空结构读取/删除、满数组添加、malloc 失败返回 ERROR；判空/判满返回 false 是正常判断。']
    ],
    comparisons: [
      ['顺序栈与链栈', '顺序栈按数组连续存储，容量固定，top 为整数；本章链栈带头节点，top 为指针。两者均限制在栈顶操作。'],
      ['循环队列与链式队列', '循环队列用下标和取模利用固定数组；链式队列用头尾指针和 next 连接节点，容量受可用内存影响。'],
      ['空与满的其他表示', '循环队列还可使用计数器或标志位区分空满，此时可用满 M 格。这些方法本章仅作概念对照，不提供逐行操作，也不能套用预留一格公式。'],
      ['复杂度与前提', '本章所有基本操作时间 O(1)、辅助空间 O(1)，假定有效结构且内存分配/释放按通常常数时间模型计。链式入操作新增一个节点。结构存储：数组 O(M)，链式 O(n)。回退快照属于网页开销。']
    ],
    pitfalls: [
      ['把 top 当作栈顶元素下标', '本章空栈 top = 0，非空时应读 data[top−1]。直接读 data[top] 会读到逻辑范围外；top == M 时还会越过数组边界。'],
      ['混用循环队列的 rear 含义', '本章 rear 指向下一空位，不是最后元素。非空时最后元素的下标为 (rear−1+M)%M。'],
      ['忘记预留一格', '物理容量 M 只能容纳 M−1 个有效队列元素；front == rear 必须表示空。满队列入队先返回 ERROR，不能覆盖队头。'],
      ['删除末节点却保留旧 rear', 'rear 若仍指向已释放节点，下次入队会通过无效指针访问内存。必须在 free 前把 rear 设为 front。'],
      ['把逻辑删除当作清零', '数组出栈或出队只改变边界变量，原格子可能保留旧值；旧值不再是有效元素，读取操作必须先判空。'],
      ['先接入再检查 malloc', '必须检查 p != NULL，再初始化字段并接入主链。失败返回 ERROR，原结构保持不变；成功申请不表示字段已经初始化。']
    ],
    quizzes: [
      { q: '容量 6 的顺序栈含 3 个元素，本章 top 为多少？', a: ['2', '3', '4'], correct: 1, why: 'top 等于元素个数，指向下次入栈位置；栈顶元素下标是 2。' },
      { q: '顺序栈 top == 0 时，出栈应先做什么？', a: ['读取 data[0]', '读取 data[−1]', '返回 ERROR，不读取数据'], correct: 2, why: '空栈没有可读取的栈顶；必须在计算和访问有效栈顶之前结束。' },
      { q: '本章顺序栈容量 M，判满条件是？', a: ['top == M', 'top == M−1', 'top == 0'], correct: 0, why: 'top 是元素个数，数组 0…M−1 共 M 个格子均可使用。' },
      { q: '带头节点链栈中，top 固定指向 H，实际栈顶是？', a: ['top->next', 'H 本身', '最后一个节点'], correct: 0, why: '头节点不存有效元素，首个数据节点为实际栈顶。' },
      { q: '物理容量 8 的本章循环队列最多存多少元素？', a: ['8', '7', '6'], correct: 1, why: '预留一格区分空和满，因此有效容量为 M−1=7。' },
      { q: 'M=6，front=4，rear=1，循环队列长度是多少？', a: ['−3', '3', '5'], correct: 1, why: '(1−4+6)%6=3，逻辑元素依次位于下标 4、5、0。' },
      { q: 'M=6，front=2，rear=1，能否入队？', a: ['不能，已满', '可以，还剩 1 个可用位置', '不能，已空'], correct: 0, why: '(rear+1)%6=2==front，已经占用 5 个有效格子。' },
      { q: '循环队列 rear 从 M−1 更新后是多少？', a: ['M', '0', 'front'], correct: 1, why: '(M−1+1)%M=0，表示下标绕回，不单独表示空或满。' },
      { q: '链式队列删除唯一数据节点，rear 应如何处理？', a: ['保留旧指针', '设为 NULL', '设为 front，指向 H'], correct: 2, why: '空队列必须 front == rear == H，后续入队才可安全修改 rear->next。' },
      { q: '链栈入栈时 malloc 失败，原结构如何变化？', a: ['清空原栈', '保持不变，返回 ERROR', '接入 NULL 数据节点'], correct: 1, why: '先检查申请结果；失败时未写入 H.next，也不释放原有节点。' },
      { q: '顺序栈出栈后，原栈顶格子的旧值一定被清零吗？', a: ['一定清零', '不一定，本章保留旧值', '必须交换到栈底'], correct: 1, why: '出栈保存输出并减 top，逻辑删除不等于清理内存。' },
      { q: '链式队列入队为何能为 O(1)？', a: ['链表内存连续', '有有效 rear，直接接入尾部，无需遍历', '先把全部数据排序'], correct: 1, why: '前提是结构合法且维护尾指针；按通常模型把一次分配和常数次字段改写视为 O(1)。' }
    ]
  };
})();

if (typeof window !== 'undefined') (() => {
  const example=(name,operation,observe,overrides={})=>{
    const {kind,op}=StackQueueLab.catalog[operation];
    return {name,id:operation==='circularQueue_add'&&!Object.keys(overrides).length?'wrap':undefined,observe,
      options:{operation,values:[12,25,37],capacity:8,front:kind==='circularQueue'?4:0,value:66,failAt:0,...overrides},
      fields:[['values',kind==='arrayStack'?'初始数据（栈底到栈顶，JSON）':kind==='linkedStack'?'初始数据（栈顶到栈底，JSON）':'初始数据（队头到队尾，JSON）'],
        ...(['arrayStack','circularQueue'].includes(kind)?[['capacity','容量 M']]:[]),...(kind==='circularQueue'?[['front','初始 front']]:[]),
        ...(op==='add'?[['value','待加入值']]:[])],
      cost:(_t,s)=>s.action+' · 端点操作在固定数组或已经定位端点的链式结构中为 O(1)。'+
        (Object.hasOwn(s.vars,'*e')?' 输出 '+(s.vars['*e']??'未写入')+'。':'')};
  };
  StackQueueContent.guide={
    title:'栈与队列 · 谁先离开',
    sections:[
      ['撤销还是排队','依次收到请求 12、25、37。若要撤销最近一条，从哪里取？若要依到达顺序处理，从哪里取？',
       [['到达顺序',['12 最早','25','37 最近']]]],
      ['从出入规则到指针','栈后进先出（LIFO），队列先进先出（FIFO）。顺序栈 top 是元素个数与下一空位，top=0 为空。循环队列 front 指队头，rear 指下一空位，容量 M−1。',
       [['顺序栈',['栈底 12','25','37 栈顶','top=3 下一空位']],['循环队列 M=8',['front=4','12 · 25 · 37','rear=7']],['带头链式结构',['H → 首元','尾部 → NULL']]]],
      ['用一格区分空与满','只在端点读写，无需将其余数据整体搬移。对 M 取模能复用前端。front==rear 表示空，(rear+1)%M==front 表示满，保留一个空位使两种状态可区分。链栈 top 指向 H，实际栈顶是 H.next。'],
      ['观察下标和端点更新','步进区分写入数组与更新边界两条语句。出队可能留存槽中旧值。链式队列删除唯一元素时，先让 rear 回到 front，再释放节点。'],
      ['给任务选取出规则','撤销与括号匹配用栈保存最近未处理对象；递归调用栈保留返回位置。BFS 用队列使先发现的待处理顶点先出队。']
    ],
    prediction:[['M=8，rear=7，当前队列未满。成功入队后 rear 是？',['8','0','7'],1,'先写 data[7]，再计算 (7+1)%8=0。']],
    transfer:[['把待撤销操作反向处理。',['栈','队列'],0,'最近加入的操作应先取出。'],['同优先级请求按到达顺序处理。',['栈','队列'],1,'从队头取最早到达者。'],['BFS 如何保存已发现待扩展顶点？',['栈','队列'],1,'队列使较早发现的顶点优先扩展。']],
    cases:[
      example('循环队列入队绕回','circularQueue_add','先写 data[7]，观察 rear 从 7 到 0。'),
      example('循环队列出队绕回','circularQueue_remove','先读取下标 7，再观察 front 从 7 到 0。',{front:7}),
      example('循环队列满','circularQueue_add','检查预留空位和失败时的原结构。',{values:[1,2,3,4,5,6,7]}),
      example('循环队列空','circularQueue_remove','front==rear，检查无读取的提前返回。',{values:[]}),
      example('顺序栈入栈','arrayStack_add','从栈底到栈顶输入，先写 data[top]。'),
      example('顺序栈出栈','arrayStack_remove','从 data[top−1] 取 37。'),
      example('满栈拒绝入栈','arrayStack_add','top==M。',{capacity:3}),
      example('空栈出栈','arrayStack_remove','top=0，不读 data[−1]。',{values:[]}),
      example('链栈出栈','linkedStack_remove','改为栈顶到栈底输入，先取 H.next 的 12。'),
      example('链式队列删除唯一节点','linkedQueue_remove','定位断链后 rear 回到 H，再观察释放。',{values:[12]})
    ],
    observe(_t,s) {
      const {top,front,rear}=s.vars;
      const cells=s.memory.map((value,i)=>{
        const slot='data['+i+']',r=s.read.includes(slot),w=s.changed.includes(slot);
        const live=top!=null?i<top:front!=null&&rear!=null&&(i-front+s.capacity)%s.capacity<(rear-front+s.capacity)%s.capacity;
        return {key:slot,value:value??'未用',note:[!live&&'逻辑范围外',i===top&&'top',i===front&&'front',i===rear&&'rear',r&&'读',w&&'写'].filter(Boolean).join(' · '),
          states:[!live&&'unused',r&&'read',w&&'write'].filter(Boolean)};
      });
      const nodes=Object.values(s.nodes).map(n=>{
        const r=s.read.some(v=>v.startsWith(n.id+'.')),w=s.changed.some(v=>v.startsWith(n.id+'.'));
        return {key:n.id,value:n.freed?'已释放':n.id==='H'?'头节点':n.data??'未初始化',
          note:n.freed?'不可读取':('next → '+(n.next??'NULL')+(r?' · 读':'')+(w?' · 写':'')),
          states:[r&&'read',w&&'write',n.freed&&'unused'].filter(Boolean)};
      });
      return {rows:[[s.memory.length?'数组槽':'链接',s.memory.length?cells:nodes]],
        facts:[['变量',s.vars],['指针',s.pointers],['条件',s.condition],['读／写',[s.read,s.changed]],['申请／释放',[s.attempts,s.frees]],['函数返回',s.done?s.action:null]]};
    },
    links:[['顺序栈入栈',{case:4}],['链式队列唯一节点',{case:9}],['图的 BFS','graph.html?guide-case=unweighted-route'],['树的层序','tree.html?guide-case=level']]
  };
})();
