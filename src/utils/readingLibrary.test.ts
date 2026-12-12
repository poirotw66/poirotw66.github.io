import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeLibrary, encodeLibrary, mergeEntries, readingPath } from './readingLibrary.ts';

const entry = { path: '/blog/64-ai-agent-guide/', visited: 100, progress: 58, saved: true, complete: false };
const catalog = new Set([entry.path]);

test('reading status is shared across translations and chapter links', () => {
  for (const url of ['/en/blog/64-ai-agent-guide/#tools', entry.path, '/blog/64-AI-agent-guide?x=1']) {
    assert.equal(readingPath(url), entry.path);
  }
});

test('reading backups round-trip and merge once per work using the latest visit', () => {
  const current = decodeLibrary(encodeLibrary([entry]), catalog);
  assert.deepEqual(current, [entry]);
  const newer = { ...entry, visited: 101, complete: true };
  assert.deepEqual(mergeEntries(current, [newer]), [newer]);
  assert.deepEqual(mergeEntries([newer], current), [newer]);
});

test('invalid and unrecognized backup destinations never reach the library', () => {
  for (const path of ['https://example.com/', '//example.com/', '/blog/../', '/blog/unknown/', '/blog/abc/?q=1', '/en/blog/abc/']) {
    assert.throws(() => decodeLibrary(encodeLibrary([{ ...entry, path }]), catalog));
  }
  for (const invalid of [{ saved: 1 }, { visited: -1 }, { progress: 101 }, { complete: 'false' }]) {
    assert.throws(() => decodeLibrary(JSON.stringify({ version: 1, items: [{ ...entry, ...invalid }] })));
  }
  assert.throws(() => decodeLibrary(encodeLibrary([entry, entry])));
  assert.throws(() => decodeLibrary('{"version":2,"items":[]}'));
});

import { completedPaths, currentState, decodeState, mergeState, storeState, libraryKey, loadState } from './readingLibrary.ts';
import { recordExperiment, recordSlide, slideResume } from '../features/library/activity.ts';

const resources = { articles:catalog, slides:new Map([['rag',4]]), labs:new Set(['routing']) };
const slide = { id:'rag', page:3, seen:[3], total:4, visited:100 };
const activity = { slides:[slide], labs:[{id:'routing',visited:10}], lists:[{name:'Study', paths:[entry.path]}] };
const state = { items:[entry], activity };

test('v1 article-only exports upgrade without losing bookmarks; merged lists and slide coverage are idempotent', () => {
  const legacy = decodeState(encodeLibrary([entry]),resources);
  assert.deepEqual(legacy, {items:[entry], activity:{ slides:[],labs:[],lists:[] }});
  assert.deepEqual(mergeState(legacy,state), state);
  const newer = decodeState(encodeLibrary([entry], activity), resources);
  newer.activity.lists[0].name = 'study';
  newer.activity.slides[0] = {...slide, page:4, seen:[4], visited:101};
  const merged = mergeState(state,newer);
  assert.equal(merged.activity.slides[0].page,4);
  assert.deepEqual(merged.activity.slides[0].seen,[3,4]);
  assert.deepEqual(merged.activity.lists,activity.lists);
  assert.deepEqual(mergeState(merged,newer),merged);
  const resized=currentState(merged,{...resources,slides:new Map([['rag',2]])});
  assert.deepEqual(resized.activity.slides[0].seen,[2]);
});

test('invalid labs, slide positions and list membership reject the entire backup', () => {
  for(const bad of [
    {labs:[{id:'unknown',visited:1}]},
    {slides:[{...slide,seen:[3,3]}]},
    {slides:[{...slide,page:5,seen:[5]}]},
    {slides:[{...slide,id:'unknown'}]},
    {lists:[{name:'Study',paths:['/blog/unrecognized/']}]},
    {lists:[{name:' ',paths:[]}]},
    {lists:[{name:'Study',paths:[]},{name:'study',paths:[]}]},
  ]) assert.throws(()=>decodeState(JSON.stringify({...state,version:1,activity:{...activity,...bad}}),resources));
});

test('course completion shares languages, ignores hash fragments and requires every step',()=>{
  const routes={agent:['/en'+entry.path+'#context'],other:[entry.path,'/blog/missing/']};
  assert.deepEqual(completedPaths([entry],routes),[]);
  assert.deepEqual(completedPaths([{...entry,complete:true}],routes),['agent']);
});

test('activity storage preserves article history, skips duplicate visits and recovers unavailable storage',()=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const data=new Map();
  try {
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>data.set(key,value)}});
    storeState(state);
    recordSlide('rag',4,4);
    recordSlide('rag',4,4);
    recordExperiment('routing');
    assert.equal(slideResume('rag',4),4);
    assert.equal(loadState().activity.labs.length,1);
    assert.deepEqual(loadState().activity.slides[0].seen,[3,4]);
    assert.deepEqual(loadState().items,[entry]);
    const snapshot=data.get(libraryKey);
    recordExperiment('../../bad');
    assert.equal(data.get(libraryKey),snapshot);
    Object.defineProperty(globalThis,'localStorage',{get(){throw new Error('blocked')}});
    assert.equal(slideResume('rag',4),1);
    assert.doesNotThrow(()=>recordExperiment('routing'));
  } finally {
    if(old) Object.defineProperty(globalThis,'localStorage',old);
    else Reflect.deleteProperty(globalThis,'localStorage');
  }
});
