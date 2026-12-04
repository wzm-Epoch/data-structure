# C 示例代码风格

本文件约定各章页面展示的 C 代码写法。依据是《数据结构（C 语言版·第 2 版）》（严蔚敏、李冬梅、吴伟民，人民邮电出版社）第 1–3 章公开正文中的代码习惯；示例本身仍为本站原创，不照抄教材算法。

## 1. 返回类型

| 场合 | 写法 |
| --- | --- |
| 可能失败的操作（初始化、插入、删除、入栈、出栈、入队、出队、取栈顶/队头） | `Status`，成功 `return OK;`，失败 `return ERROR;` |
| 只回答是/否的判定（判空、判满） | `bool`，与教材 `StackEmpty` 一类接口一致 |
| 返回结点或位置的算法（按位查找、按值查找） | 保留 `Node *` / `int`，找不到返回 `NULL` / `0` |
| 只做访问、无返回值的算法（遍历、逆置） | `void` |

`Status`、`OK`、`ERROR`、`OVERFLOW` 在使用 `Status` 的章节的结构定义中提供：

```c
#define OK 1
#define ERROR 0
#define OVERFLOW -2
typedef int Status;
```

失败时返回 `ERROR`，逐句演示停在相应分支。边界检查失败时原结构不变。链表建表过程中申请失败时，已接入的部分仍由调用方管理。

## 2. 类型与命名

| 结构 | 类型名 | 元素类型 | 容量宏 |
| --- | --- | --- | --- |
| 顺序表 | `SqList` | `ElemType` | `MAXSIZE` |
| 单链表 / 双链表 | `Node` / `DNode` | `ElemType` | — |
| 顺序栈 | `SqStack` | `ElemType` | `MAXSIZE` |
| 链栈 | `LinkStack`（`StackNode`） | `ElemType` | — |
| 循环队列 | `SqQueue` | `ElemType` | `MAXQSIZE` |
| 链式队列 | `LinkQueue`（`QNode`） | `ElemType` | — |
| 定长顺序串 | `SString` | `ElemType`（`unsigned char`） | `M` |
| 二叉树 | `BiTNode` / `BiTree` | `ElemType` | `CAP` |

整数元素统一为 `typedef int ElemType;`，对应本站的 32 位整数数据模型；不额外区分 `SElemType` / `QElemType`，避免同一份数据在不同页面出现两套元素类型名。

函数名沿用教材：

- 顺序表：`ListInsert`、`ListDelete`、`GetElem`
- 栈：`InitStack`、`StackEmpty`、`StackFull`、`GetTop`、`Push`、`Pop`
- 队列：`InitQueue`、`QueueEmpty`、`QueueFull`、`GetHead`、`EnQueue`、`DeQueue`
- 链表：`LinkInsert`、`LinkDelete`、`GetNode`、`Locate`、`HeadBuild`、`TailBuild`、`Traverse`、`Reverse`
- 串：`StrAssign`、`StrCopy`、`StrEmpty`、`StrLength`、`ClearString`、`StrCompare`、`Concat`、`SubString`、`StrInsert`、`StrDelete`、`Replace`、`GetNext`、`GetNextval`、`Index_BF`、`Index_KMP`、`Index_KMPval`
- 树：`Pre`、`In`、`Post`、`Height`、`Count`、`Leaves`、`Mirror`、`Path`、`Lca`、`Build`、`Thread`、`Convert`、`Restore`、`Huffman` 等

树的返回值承载数据或指针（高度、计数、结点指针、成功 1/失败 0），不统一包装成 `Status`；这与教材中 `BiTree` 返回指针、统计函数返回整数的写法一致。串的匹配函数返回逻辑位置或 0，也不用 `Status`。

## 3. 注释

- 用行尾 `//`，说明本行**读写了什么**或**边界含义**，例如 `S->top == MAXSIZE` 旁写“栈满”。
- 只解释当前行，不复述教材原句，也不写空话（“执行赋值”之类）。
- 关键顺序要说明原因，例如先 `p->next = q->next` 再 `free(q)`，注释写“先断开链接再释放”。

## 4. 格式

- 4 个空格缩进，`{` 与函数名/`if`/`while` 同行。
- 手写示例的单条 `if`/`for` 可以省略大括号。多条语句使用大括号。固定语句生成器可保留条件块，以明确分步和插桩边界。
- 指针星号贴变量名：`Node *p`。
- 函数原型不写 `void` 参数占位以外的修饰；C 代码不出现 C++ 的 `&` 引用参数、`new`/`delete`、`cout`/`cin`。

## 5. 与教材的差异（有意保留）

| 项目 | 教材第 2 版 | 本站 |
| --- | --- | --- |
| 语言 | 类 C / C++ 混排（`new`、引用参数） | 纯 C11：`malloc`/`free`、指针参数 |
| 顺序栈 | `base`/`top` 指针，空栈 `top == base` | `top` 为元素个数，空栈 `top == 0`，满栈 `top == MAXSIZE` |
| 链栈 | 不带头结点，`S` 直接指向栈顶 | 统一带头结点 H，栈顶为 `top->next` |
| 链队 | 带头结点，删唯一元素时 `rear = front` | 相同 |
| 循环队列 | 少用一个元素，满 `(rear+1)%MAXQSIZE == front` | 相同 |
| 失败处理 | 部分算法 `exit(OVERFLOW)` | 使用 `return ERROR`，按各操作的约定保存状态 |

顺序栈与链栈的差异是本站既有约定，页面需在“约定”或“结构定义”处说明；其余与教材保持一致。

## 6. 后续章节的类型与返回值

九个实验页使用同一套 C11 书写约定。状态、布尔判定、逻辑位置、结点指针和计算值按各自语义选择返回类型。固定语句生成器保留条件块，逐句轨迹与 C 对照都依据这些语句定位。

- **图**使用 `MGraph` 保存顶点数、逻辑边数、存在矩阵及权值矩阵。工作台的 `n/m/has/weight` 对应 `G.vexnum/G.arcnum/G.has/G.weight`。邻接表是同一张图的展示与输入形式。遍历和最短路径等过程写入各自结果数组，C 返回类型为 `void`。并查集 `Find` 仍返回代表元。
- **查找**用 `KeyType` 表示 `int32_t` 关键字。二叉搜索树、AVL 和红黑树的函数使用 `BSTNode`，它是共用申请池类型 `SearchNode` 的别名。多路树和链地址函数使用 `SearchNode`。下标、逻辑位置、空指针和判定各有自己的含义。
- **排序**用 `RedType` 保存关键字、身份与原次序，用 `SqList` 保存主区和有效长度。图解 `A/n` 对应 `L.data/L.length`。比较结果保留三态，值域映射用 `int64_t`，辅助区与外存段仍保存完整记录。
- **算法设计与应用**用 `DPTable` 保存状态值、已计算标记和可达标记。图解的 `D/K/R` 对应 `DP.value/DP.known/DP.reachable`。求解值、计数和恢复记录沿用各算法的数值语义。

后四章的类型来自本站实际数据模型，以公开章节中出现的书写习惯为参照。

## 7. 校验

```powershell
node tests/c-parity.cjs              # 顺序表：页面 C 与轨迹逐例对照
node tests/linked-c-parity.cjs       # 链表：全部算法与申请失败
node tests/stack-queue-c-parity.cjs  # 栈与队列：四种结构、边界与失败分支
node tests/string-c-parity.cjs       # 串：全部位置、两种重叠策略、next/nextval
node tests/tree-c-parity.cjs         # 树：遍历、重建、线索、哈夫曼、并查集
node tests/graph-c-parity.cjs        # 图：终态、计数与下载片段
node tests/graph-step-parity.cjs     # 图：逐赋值状态
node tests/search-c-parity.cjs       # 查找：终态
node tests/search-step-parity.cjs    # 查找：逐赋值状态
node tests/sort-c-parity.cjs         # 排序：记录、归并段与计数
node tests/algorithm-c-parity.cjs    # 算法设计：终态、DP、恢复与计数
node --test tests/*.test.cjs         # 语义、快照、边界及 C 风格回归
```

C 对照会真正编译页面展示的源码（`-std=c11 -Wall -Wextra -pedantic`），不是另写一份参考实现。修改 C 行文字后必须同步检查行标记，否则轨迹会指错行。
