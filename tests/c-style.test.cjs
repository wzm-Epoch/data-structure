const test = require('node:test');
const assert = require('node:assert/strict');

const Sequence = require('../js/engine');
const Linked = require('../js/linked-engine');
const StackQueue = require('../js/stack-queue-engine');
const StringLab = require('../js/string-engine');
const Tree = require('../js/tree-engine');
const Graph = require('../js/graph-engine');
const Search = require('../js/search-engine');
const Sort = require('../js/sort-engine');
const Algorithm = require('../js/algorithm-engine');

test('C 风格：线性结构与树保留结构名、元素类型及状态常量', () => {
  const declarations = [
    [Sequence.declaration(8), 'SqList'],
    [Linked.declaration('double'), 'DNode'],
    [StackQueue.declaration('arrayStack'), 'SqStack'],
    [StackQueue.declaration('linkedStack'), 'LinkStack'],
    [StackQueue.declaration('circularQueue'), 'SqQueue'],
    [StackQueue.declaration('linkedQueue'), 'LinkQueue'],
    [StringLab.declaration(), 'SString']
  ];
  for (const [source, type] of declarations) {
    assert.match(source, new RegExp('\\b' + type + '\\b'));
    assert.match(source, /typedef int Status;/);
    assert.match(source, /#define OK 1\b/);
    assert.match(source, /#define ERROR 0\b/);
    assert.match(source, /typedef (?:int|unsigned char) ElemType;/);
  }
  assert.match(Tree.declaration(), /typedef BiTNode \*BiTree;/);
  assert.match(Tree.snippet('buildPre'), /\bBiTree Build\(/);
});

test('C 风格：图和查找显示实际类型与不同的返回语义', () => {
  const bfs = Graph.snippet('bfs');
  assert.match(bfs, /} MGraph;/);
  assert.match(bfs, /bool has\[CAP\]\[CAP\];/);
  assert.match(bfs, /int64_t weight\[CAP\]\[CAP\];/);
  assert.match(bfs, /void BFS\(/);
  assert.match(bfs, /\bG\.has\[u\]\[v\]/);
  assert.match(Graph.snippet('kruskal'), /int64_t Find\(int64_t u\)/);

  const binary = Search.snippet('bst-find');
  assert.match(binary, /typedef int32_t KeyType;/);
  assert.match(binary, /typedef SearchNode BSTNode;/);
  assert.match(binary, /BSTNode \*Find\(BSTNode \*p, KeyType key\)/);
  assert.match(Search.snippet('bplus-find'), /SearchNode \*MultiFind\(/);
});

test('C 风格：排序主区和 DP 表的字段映射与轨迹使用同一行号', () => {
  const sort = Sort.generate({operation:'insertion', values:[3,1,2]});
  const sortSource = Sort.cSource(sort.operation);
  const sortLines = Sort.source;
  assert.match(sortSource, /} RedType;/);
  assert.match(sortSource, /RedType data\[MAXSIZE\];\s+int length;\s+} SqList;/);
  assert.match(sortSource, /\bL\.data\[i\] = r;/);
  const sortLine = sort.steps.find(step =>
    step.line !== null && /\bL\.data\[/.test(sortLines[step.line - 1]));
  assert.ok(sortLine);
  assert.ok(sortSource.includes(sortLines[sortLine.line - 1]));

  const dp = Algorithm.generate({operation:'coinmin', input:Algorithm.catalog.coinmin.example});
  assert.match(Algorithm.declaration, /int64_t known\[MAXSTATE\];/);
  const dpLine = dp.steps.find(step =>
    step.line !== null && /\bDP\.(?:known|reachable)\[/.test(dp.code[step.line - 1]));
  assert.ok(dpLine);
  assert.match(Algorithm.cProgram(dp), /DP\.reachable\[i\]/);
});
