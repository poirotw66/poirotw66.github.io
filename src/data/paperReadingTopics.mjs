/**
 * Stable taxonomy for Paper Reading. Content frontmatter, hub cards, generated
 * topic pages, and validation all consume these IDs rather than local lists.
 */
export const PAPER_READING_TOPICS = Object.freeze([
  {
    id: 'sequence-modeling-foundations',
    title: { zh: '序列建模基礎', en: 'Sequence Modeling Foundations' },
    description: {
      zh: '從經典的編碼器、解碼器和自注意力機制學起，看看模型如何把一個序列轉換成另一個序列。',
      en: 'Build a foundation for reading sequence-transduction papers through classic encoder–decoder and self-attention architectures.',
    },
    readerQuestion: {
      zh: '這些方法改變了序列模型處理資料的哪一步？哪些實驗結果對今天的系統仍有參考價值？',
      en: 'Which step in sequence processing did each method change? Which findings still apply to current systems?',
    },
  },
  {
    id: 'computer-vision-foundations',
    title: { zh: '電腦視覺基礎', en: 'Computer Vision Foundations' },
    description: {
      zh: '從經典視覺模型學起，看看作者怎麼設計架構、訓練模型，再用實驗檢驗方法是否有效。',
      en: 'Study how researchers designed and trained classic vision models and tested whether their methods worked.',
    },
    readerQuestion: {
      zh: '經典模型的哪些設計至今仍然實用？有哪些實驗結果支持這些做法？',
      en: 'Which design choices from classic models still work today? What experiments support them?',
    },
  },
  {
    id: 'retrieval-rag',
    title: { zh: '檢索、RAG 與證據基礎', en: 'Retrieval, RAG & Evidence Grounding' },
    description: {
      zh: '探索多模態檢索、GraphRAG、重排、證據發現與可追溯回答的工程取捨。',
      en: 'Explore engineering trade-offs in multimodal retrieval, GraphRAG, ranking, evidence discovery, and traceable answers.',
    },
    readerQuestion: {
      zh: '資料量變大、工具變多時，系統要怎麼找到能查證的資料來支持回答？',
      en: 'How can a system find reliable sources for its answers as it gains access to more data and tools?',
    },
  },
  {
    id: 'agent-evaluation-observability',
    title: { zh: 'Agent 評測與可觀測性', en: 'Agent Evaluation & Observability' },
    description: {
      zh: '對照任務結果、執行紀錄、運行指標和基準測試，判斷 Agent 是否可靠。',
      en: 'Examine whether agents are actually reliable through task outcomes, trajectories, runtime signals, and benchmarks.',
    },
    readerQuestion: {
      zh: '除了最後答案，我們還要觀察與驗證哪些訊號，才能相信 Agent 完成了工作？',
      en: 'Beyond the final answer, which signals must we observe and verify before trusting that an agent completed its work?',
    },
  },
  {
    id: 'agent-memory-adaptation',
    title: { zh: 'Agent 記憶與適應', en: 'Agent Memory & Adaptation' },
    description: {
      zh: '理解長期任務中的記憶層次、索引更新、持久狀態與安全的系統適應。',
      en: 'Understand memory layers, index updates, durable state, and safe system adaptation for long-horizon tasks.',
    },
    readerQuestion: {
      zh: '系統要記住、更新或遺忘什麼，才能隨時間變好而不累積錯誤？',
      en: 'What should a system remember, update, or forget to improve over time without accumulating errors?',
    },
  },
  {
    id: 'agent-safety-governance',
    title: { zh: 'Agent 安全與治理', en: 'Agent Safety & Governance' },
    description: {
      zh: '從風險注入、稽核、權限與 rollback，檢視 Agent 在真實執行環境的控制邊界。',
      en: 'Examine control boundaries for agents in real execution environments: risk injection, auditing, permissions, and rollback.',
    },
    readerQuestion: {
      zh: '任務完成之外，如何證明 Agent 的過程、記憶與副作用仍在可控範圍？',
      en: 'Beyond task completion, how do we show that an agent’s process, memory, and side effects remain controlled?',
    },
  },
  {
    id: 'tool-use-coding-agents',
    title: { zh: '工具使用與 Coding Agents', en: 'Tool Use & Coding Agents' },
    description: {
      zh: '研究工具發現、schema context、程式任務與可驗證執行如何共同影響 Agent 表現。',
      en: 'Study how tool discovery, schema context, coding tasks, and verifiable execution jointly shape agent performance.',
    },
    readerQuestion: {
      zh: '當 Agent 要選工具、改程式並執行時，如何降低 context 與操作錯誤？',
      en: 'When an agent must choose tools, edit code, and execute actions, how can we reduce context and operational errors?',
    },
  },
  {
    id: 'generative-media-interaction',
    title: { zh: '生成媒體與互動系統', en: 'Generative Media & Interactive Systems' },
    description: {
      zh: '從編輯樂譜到生成互動世界，看看使用者能控制哪些變化、系統如何維持前後連貫，以及評測能驗證到什麼程度。',
      en: 'Study state, control scope and continuity in generated artifacts—from symbolic score editing to interactive world generation—and the limits of their evaluation evidence.',
    },
    readerQuestion: {
      zh: '生成系統如何修改當前作品、保留先前結果，並讓控制只在正確範圍生效？',
      en: 'How can a generative system edit the current artifact, preserve prior results, and apply controls only within their intended scope?',
    },
  },
]);

export const PAPER_READING_TOPIC_IDS = Object.freeze(PAPER_READING_TOPICS.map((topic) => topic.id));

export const MIN_PAPER_READING_TOPIC_ENTRIES = 2;

export function getPaperReadingTopicById(id) {
  return PAPER_READING_TOPICS.find((topic) => topic.id === id);
}
