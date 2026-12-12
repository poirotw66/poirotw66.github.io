import { glossary } from './glossary.ts';
type Id = typeof glossary[number]['id'];
// Three deliberate comparisons per topic, ordered for the next reading step.
export const neighbors = {
  agent:['routing','tool-use','memory'],
  'agentic-rag':['rag','agent','evaluation'],
  attention:['token','context-window','embedding'],
  benchmark:['evaluation','harness','agentic-rag'],
  bm25:['embedding','hybrid-retrieval','reranking'],
  chunking:['ocr','embedding','context-window'],
  'context-engineering':['context-window','memory','rag'],
  'context-window':['token','attention','context-engineering'],
  embedding:['bm25','chunking','hybrid-retrieval'],
  evaluation:['benchmark','reranking','routing'],
  harness:['agent','evaluation','tool-use'],
  'hybrid-retrieval':['bm25','embedding','reranking'],
  mcp:['tool-use','agent','harness'],
  memory:['context-engineering','agent','context-window'],
  ocr:['chunking','rag','evaluation'],
  rag:['chunking','hybrid-retrieval','agentic-rag'],
  reranking:['hybrid-retrieval','evaluation','rag'],
  routing:['agent','agentic-rag','harness'],
  token:['context-window','attention','chunking'],
  'tool-use':['mcp','routing','agent'],
} as const satisfies Record<Id,readonly [Id,Id,Id]>;
export const labs:Partial<Record<Id,string>> = {
  agent:'workflow', 'agentic-rag':'workflow', attention:'context', bm25:'hybrid',
  'context-engineering':'context', 'context-window':'context', embedding:'vector',
  harness:'workflow', 'hybrid-retrieval':'hybrid', memory:'context', rag:'hallucination',
  reranking:'reranker','tool-use':'workflow',
};
