const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const pages = [
  ['sequence','SequenceGuide','SequenceLab'], ['linked','LinkedContent','LinkedLab'],
  ['stack-queue','StackQueueContent','StackQueueLab'], ['string','StringContent','StringLab'],
  ['tree','TreeContent','TreeLab'], ['graph','GraphContent','GraphEngine'],
  ['search','SearchContent','SearchEngine'], ['sort','SortContent','SortEngine'],
  ['algorithm','AlgorithmContent','AlgorithmEngine']
];
function read(file) {
  return fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');
}
function load([name, contentKey, engineKey]) {
  const context = vm.createContext({});
  context.window = context;
  for (const [,file] of read(name + '.html').matchAll(/src="(js\/[^"]+)"/g)) {
    if (/shell|app|concept-guide/.test(file)) continue;
    vm.runInContext(read(file), context, {filename:file});
  }
  const course = context[contentKey], engine = context[engineKey];
  return {guide:course.guide || course, engine};
}
function run(name, engine, example) {
  const o = example.options;
  return engine.generate(name === 'sequence' && o.operation === 'access' ? {...o,position:o.position+1} : o);
}

test('all guide presets use the chapter engine and project every snapshot', () => {
  for (const page of pages) {
    const {guide,engine} = load(page);
    assert.equal(guide.sections.length,5,page[0]);
    assert.ok(guide.prediction.length && guide.transfer.length,page[0]);
    for (const example of guide.cases) {
      if (example.rejected) {
        assert.throws(() => run(page[0],engine,example), ErrorPattern[page[0]]);
        continue;
      }
      const t = run(page[0],engine,example);
      assert.equal(t.steps[0].line,null,example.name);
      assert.ok(t.steps.length > 1,example.name);
      for (const s of t.steps) assert.ok(guide.observe(t,s).rows.length,example.name);
    }
  }
});
const ErrorPattern = {graph:/拒绝负权/,search:/非降序/,sort:/内存容量/};

test('guide counterexamples preserve the textbook distinctions', () => {
  const chapters=Object.fromEntries(pages.map(row=>[row[0],load(row)]));
  const trace=(name,i)=>{
    const {guide,engine}=chapters[name];
    return run(name,engine,guide.cases[i]);
  };
  const end=(name,i)=>trace(name,i).steps.at(-1);
  const moves=(name,i)=>trace(name,i).steps.flatMap(s=>s.move?[[s.move.from,s.move.to]]:[]);
  assert.deepEqual(JSON.parse(JSON.stringify(moves('sequence',1))),[[3,4],[2,3],[1,2]]);
  assert.deepEqual(JSON.parse(JSON.stringify(moves('sequence',2))),[[2,1],[3,2]]);
  assert.equal(end('sequence',2).memory[3],95);
  assert.equal(end('sequence',9).result,false);
  assert.equal(end('linked',1).nodes.S.next,'S');
  assert.equal(end('linked',8).pointers.s,null);
  const queue=trace('stack-queue',9).steps;
  assert.ok(queue.findIndex(s=>s.pointers.rear==='H') < queue.findIndex(s=>s.nodes.N1.freed));
  assert.equal(end('stack-queue',0).vars.rear,0);
  assert.equal(end('stack-queue',6).result,false);
  assert.equal(end('string',0).result,3);
  assert.equal(end('string',3).out.slice(0,3).join(','),'1,2,3');
  assert.equal(end('string',4).vars.count,1);
  assert.equal(end('string',9).S.data.slice(0,2).join(''),'AA');
  assert.equal(end('tree',0).out.slice(0,4).join(','),'2,4,1,3');
  assert.equal(end('tree',10).wpl,0);
  const route=trace('graph',1), {engine: graph}=chapters.graph;
  assert.equal(graph.pathResult(route,0,1).path.join(','),'0,2,1');
  assert.equal(graph.pathResult(trace('graph',0),0,1).distance,1);
  assert.equal(graph.pathResult(trace('graph',5),0,3).path.length,0);
  assert.equal(end('search',0).comparisons,3);
  assert.equal(end('search',1).comparisons,7);
  assert.equal(end('sort',0).A.map(r=>r.id).join(','),'C,A,B');
  assert.equal(end('sort',1).A.map(r=>r.id).join(','),'C,B,A');
  assert.equal(end('algorithm',0).answer,3);
  assert.equal(end('algorithm',1).answer,6);
  assert.equal(end('algorithm',9).total,120);
  assert.equal(end('algorithm',9).solutions.length,32);
});
