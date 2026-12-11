import test from 'node:test';
import assert from 'node:assert/strict';
import { checkSchema,overlap } from './site-health.mjs';
import { glossary } from '../src/data/glossary.ts';
import { neighbors } from '../src/data/topicGraph.ts';
import { notes } from '../src/data/engineeringNotes.ts';

test('schema checks catch malformed JSON and missing article metadata',()=>{
  const errors=checkSchema('<script type="application/ld+json">{</script>','/','Article');
  for(const key of ['invalid JSON-LD','canonical','Article','breadcrumbs']) assert.ok(errors.includes(key));
});
test('similar titles are grouped and unrelated topics excluded',()=>{
  const rows=['RAG 檢索效率測試','RAG 檢索效率測試方法','天氣'].map((title,i)=>({title,slug:String(i)}));
  assert.deepEqual(overlap(rows).map(r=>[r.a,r.b]),[['1','0']]);
});
test('all terms have three distinct real neighbors and are reachable from RAG',()=>{
  const ids=new Set(glossary.map(g=>g.id));
  const seen=new Set(['rag']);
  for(const id of seen) {
    assert.equal(new Set([id,...neighbors[id]]).size,4);
    for(const peer of neighbors[id]) { assert.ok(ids.has(peer)); seen.add(peer); }
  }
  assert.deepEqual(seen,ids);
});
test('engineering notes have paired paragraphs and unique URL fragments',()=>{
  assert.equal(new Set(notes.map(n=>n.id)).size,notes.length);
  for(const note of notes){
    assert.equal(note.en.length,note.zh.length);
    assert.ok(note.zh.length>=3 && note.en.every(Boolean) && note.zh.every(Boolean));
    assert.ok(glossary.some(term=>term.id===note.term));
  }
});
