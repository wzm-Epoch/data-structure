(function (root) {
  'use strict';
  const values = [86, 92, 78, 95];
  function example(name, operation, position, observe, overrides = {}) {
    return {name, observe, options: {operation, values, position, value: 90, capacity: 8, ...overrides},
      fields: [['values','成绩数组（JSON）'], ['position', operation === 'access' ? '数组下标 k（从 0 起）' : '逻辑位置 p（从 1 起）'],
        ['capacity','MAXSIZE'], ...(operation === 'insert' ? [['value','插入成绩']] : [])],
      cost: (_t,s) => {
        if (!s.result) return '返回 ERROR · 移动 0 次。位置或容量检查失败，原逻辑表保持完整。';
        if (operation === 'access') return '输出 ' + s.vars.e + ' · 按下标访问 O(1)，无序表按值查找最坏 O(n)。';
        const insert = operation === 'insert';
        return (insert ? '插入成功' : '输出 ' + s.vars.e) + ' · 移动 ' + s.moves + ' 次（' +
          (insert ? 'n − p + 1' : 'n − p') + '）。尾部操作零移位，最坏 O(n)，辅助空间 O(1)。';
      }};
  }
  function observe(t,s) {
    return {
      rows: [['data · 物理数组', s.memory.map((value, i) => {
        const read = s.read.includes(i), write = s.write.includes(i), used = i < s.length;
        return {key: '下标 ' + i, value: value ?? '未用', states: [read && 'read', write && 'write', !used && 'unused'].filter(Boolean),
          note: [used ? '位置 ' + (i + 1) : value === null ? '表外 · 未用' : '表外 · 槽中有值', read && '读', write && '写'].filter(Boolean).join(' · ')};
      })]],
      facts: [['length / MAXSIZE', s.length + ' / ' + t.capacity], ['有效下标', s.length ? '0–' + (s.length-1) : '无'],
        ['变量', s.vars], ['当前 C 条件', s.condition], ['读取 / 写入下标', [s.read, s.write]],
        ['复制方向', s.move ? s.move.from + ' → ' + s.move.to : '—'], ['累计移动',s.moves],
        ['逻辑表',s.memory.slice(0,s.length)], ['函数返回',s.done?s.action:null]],
      note: t.operation === 'access' ? 'k = ' + (s.vars.i-1) + '，传入 i = k + 1 = ' + s.vars.i +
        '。0 ≤ k < length：' + (s.vars.i >= 1 && s.vars.i <= s.length ? '成立' : '不成立') + '。' : ''
    };
  }
  root.SequenceGuide = {
    title: '顺序表 · 从登记位置到数组下标',
    sections: [
      ['按登记顺序找成绩','按登记顺序找到第 3 条，想一想在第 2 个位置加一条、删除第 4 条和原序遍历分别会影响哪些记录。登记顺序是逻辑关系，连续数组是其中一种实现。',
        [['登记顺序',['1 · 小明 86','2 · 小红 92','3 · 小李 78','4 · 小王 95','5 · 小张 88']]]],
      ['把记录放进连续数组','取前四位同学的成绩，使用 8 个等宽连续槽。length 决定有效区，MAXSIZE 决定数组容量。空表没有有效下标。'],
      ['用下标直接算位置','示意假设首地址为 1000，每个元素宽 4 字节。直接计算地址使按位访问为 O(1)，遍历 n 项为 O(n)，元素间无需链接指针。数组满时插入失败。支持扩容的实现需要管理容量，扩容可能迁移旧元素。'],
      ['观察三种操作','先判断，再步进核对读写下标。复制后源格仍保留原值，表长只在更新语句执行后改变。'],
      ['按访问和修改频率选型','顺序表需要连续存储空间，按位定位便捷。单链表各节点可以分别分配，每个节点多存一个链接。链表局部插删的优势依赖已持有有效前驱。']
    ],
    prediction: [['在位置 2 插入时，哪一格应最先读取？',['data[1]','data[3]'],1,'先保护末尾的 95，执行 3 → 4。若先执行 1 → 2，原来的 78 会被覆盖。']],
    transfer: [
      ['经常取第 k 条成绩，登记后少修改。',['顺序表','单链表'],0,'顺序表能按下标直接定位。'],
      ['已经持有有效前驱，频繁在它后面改名单。',['顺序表','单链表'],1,'单链表只需局部改链。如果只给位置，还要算上寻找前驱的最坏 O(n)。']
    ],
    cases: [
      example('按下标访问 k=2','access',2,'核对 data[2] 读出 78，length 仍为 4。'),
      example('中间插入位置 2','insert',2,'依次找出 3 → 4、2 → 3、1 → 2，再看写入和新长度。'),
      example('中间删除位置 2','delete',2,'保存 92 后观察 2 → 1、3 → 2。最后 data[3] 可以留旧值 95。'),
      example('访问负下标','access',-1,'检查返回前是否读取了数组。'),
      example('访问 k=length','access',4,'比较物理槽位与当前有效下标。'),
      example('空表访问','access',0,'此时没有任何有效下标。',{values:[]}),
      example('首插','insert',1,'解释四次右移。'),
      example('尾插','insert',5,'找出零移位时仍需执行的写入。'),
      example('空表插入','insert',1,'空表的唯一合法插入位置是 1。',{values:[]}),
      example('满表插入','insert',2,'找出容量判断和提前返回。',{capacity:4}),
      example('越界插入','insert',6,'先检查位置，再检查容量。'),
      example('首删','delete',1,'观察三个后继依次左移。'),
      example('尾删','delete',4,'解释零移位和表外旧值。'),
      example('空表删除','delete',1,'检查提前返回。',{values:[]}),
      example('越界删除','delete',5,'第 5 个物理槽不属于逻辑表。'),
      example('五条成绩删第 4 条','delete',4,'观察 88 填入 95 留下的逻辑位置。',{values:[...values,88]})
    ],
    observe,
    decorate({showSnapshot}, model, design) {
      showSnapshot(model, {operation:'access',values,position:3,capacity:8}, '初始模型 · 尚未执行。length = 4，MAXSIZE = 8，有效下标为 0–3。');
      design.innerHTML = '<p><code>address(i) = base + i × sizeof(T)</code></p><label for="cg-address">选择数组下标 i</label><select id="cg-address"><option>0</option><option>1</option><option selected>2</option><option>3</option></select><p><output for="cg-address" aria-live="polite"></output></p>';
      const select = design.querySelector('select'), result = design.querySelector('output');
      const update = () => { result.textContent = 'address(' + select.value + ') = 1000 + ' + select.value + ' × 4 = ' + (1000 + Number(select.value)*4); };
      select.onchange = update;
      update();
    },
    links: [['复核访问与插删',{case:0}],['带头单链表导读','linked.html#view-concept']]
  };
})(globalThis);
