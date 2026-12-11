import type { Lang } from '../i18n/ui';
import { toLocalizedPath } from '../i18n/utils.ts';

type Reading = 'blog' | 'paperReading';
export type PageKind = Reading | 'projects';
type Section = 'case-design' | 'case-evaluation' | 'case-failures';

interface Connection {
  project: string;
  kind: Reading;
  slug: string;
  section?: Section;
  question: Record<Lang, string>;
}

// Each question should make sense in both directions. Related research is
// context for a design choice, not a claim that the project used the paper.
export const projectConnections: readonly Connection[] = [
  {
    project: 'agentic-rag', kind: 'blog', slug: '157-rag-rule-first-routing', section: 'case-design',
    question: { zh: '規則命中關鍵字時，哪些線索提醒我們還需要補問？', en: 'Even when a keyword matches, what clues suggest a follow-up question is needed?' },
  },
  {
    project: 'agentic-rag', kind: 'blog', slug: '85-trec-rag-2026-rag-evaluation-harness', section: 'case-evaluation',
    question: { zh: '重跑同一組問題時，要保留哪些證據才能比較兩個版本？', en: 'What evidence do you need to compare two versions on the same queries?' },
  },
  {
    project: 'agentic-rag', kind: 'paperReading', slug: '13-bm25-wins-at-scale', section: 'case-design',
    question: { zh: '混合檢索中，關鍵字搜尋能補回哪些向量搜尋漏掉的文件？', en: 'Which documents might keyword search recover when vector search misses them?' },
  },
  {
    project: 'agentic-rag', kind: 'paperReading', slug: '57-agentic-rag-causal-failure-attribution', section: 'case-failures',
    question: { zh: '明明找到了正確文件，答案為什麼仍會混入其他主題？', en: 'Why can an answer drift off topic even after retrieving the right document?' },
  },
  {
    project: 'agentic-ai-platform', kind: 'blog', slug: '158-agent-workflow-router', section: 'case-design',
    question: { zh: '哪些判斷交給模型，哪些分流規則留在主流程？', en: 'Which decisions belong to the model and which stay in the main workflow?' },
  },
  {
    project: 'agentic-ai-platform', kind: 'blog', slug: '154-gemini-decisions-api', section: 'case-failures',
    question: { zh: '一則訊息同時提出兩個需求時，如何辨認分流錯誤？', en: 'How can you spot a routing error when one message contains two requests?' },
  },
  {
    project: 'agentic-ai-platform', kind: 'paperReading', slug: '49-tool-calls-workflows-fail', section: 'case-evaluation',
    question: { zh: '工具回報成功後，怎麼驗證使用者收到的結果？', en: 'After a tool reports success, how do you check the result the user receives?' },
  },
  {
    project: 'ocr-automation', kind: 'blog', slug: '159-ocr-field-normalization', section: 'case-failures',
    question: { zh: '新增一種收據版型時，怎麼避免改壞既有欄位？', en: 'How can a new receipt layout be added without breaking existing fields?' },
  },
  {
    project: 'ocr-automation', kind: 'blog', slug: '132-llm-output-formats-understanding-interfaces', section: 'case-evaluation',
    question: { zh: '收據轉成 JSON 之後，下游系統需要逐欄核對什麼？', en: 'Once a receipt becomes JSON, which fields need to be checked individually?' },
  },
  {
    project: 'ocr-automation', kind: 'paperReading', slug: '38-yolo-you-only-look-once', section: 'case-design',
    question: { zh: '原始 YOLO 的定位問題，在 YOLOv7 收據管線中會如何影響文字辨識？', en: 'How could the localization errors discussed in the original YOLO paper affect a YOLOv7 receipt pipeline?' },
  },
  {
    project: 'teams-agent', kind: 'blog', slug: '160-teams-knowledge-publishing',
    question: { zh: '更新支援文件後，要在對話中重測哪些問題？', en: 'Which support questions should you replay after updating the documentation?' },
  },
  {
    project: 'teams-agent', kind: 'paperReading', slug: '86-loopjacking-approval-binding',
    question: { zh: '使用者確認的內容，和模擬工單最後記錄的內容是否一致？', en: 'Does the simulated ticket match what the user confirmed?' },
  },
  {
    project: 'teams-backoffice', kind: 'blog', slug: '160-teams-knowledge-publishing',
    question: { zh: '如何確認發布的知識版本和後台記錄一致？', en: 'How do you reconcile the published version with the back-office record?' },
  },
  {
    project: 'teams-backoffice', kind: 'blog', slug: '143-llm-wiki-knowledge-change-validation',
    question: { zh: '一筆知識變更會影響哪些答案，發布前怎麼檢查？', en: 'Which answers could change after an edit and how can reviewers check before publication?' },
  },
  {
    project: 'teams-backoffice', kind: 'paperReading', slug: '78-stale-document-poisoning',
    question: { zh: '文件更新之後，舊版內容何時失效？', en: 'When does an older document stop being valid after an update?' },
  },
  {
    project: 'pdf-to-markdown-converter', kind: 'paperReading', slug: '48-vikingrag-structured-document-retrieval',
    question: { zh: 'PDF 轉成 Markdown 時，保留章節階層對後續檢索有什麼幫助？', en: 'How can preserving section hierarchy during PDF conversion help retrieval?' },
  },
  {
    project: 'pdf2ppt', kind: 'blog', slug: '147-gravityocr-self-speculative-decoding',
    question: { zh: 'OCR 解碼加快後，整份投影片轉檔還有哪些步驟需要計時？', en: 'If OCR decoding gets faster, what else needs timing during slide conversion?' },
  },
  {
    project: 'portfolio-opening-bell-agent', kind: 'paperReading', slug: '18-finrank-evidence-grounded-rag',
    question: { zh: '多家公司同時出現在摘要裡，如何對照每筆資料的公司與日期？', en: 'How can you check the company and date behind each item in a multi-company summary?' },
  },
  {
    project: 'realtime-voice-ai-project', kind: 'blog', slug: '34-model-context-protocol-mcp',
    question: { zh: '即時語音對話如何接上外部工具？', en: 'How can a live voice conversation connect to external tools?' },
  },
  {
    project: 'ppt2preview', kind: 'blog', slug: '132-llm-output-formats-understanding-interfaces',
    question: { zh: '哪些投影片需要搭配語音和影像才能說清楚？', en: 'Which slides benefit from narration and video?' },
  },
  {
    project: 'titanic', kind: 'blog', slug: '129-nvidia-kumo-tabular-synthetic-table-in-context-learning',
    question: { zh: '比較特徵工程與範例學習時，如何讓兩邊使用相同的表格資訊？', en: 'How can feature engineering and in-context learning be compared on the same tabular inputs?' },
  },
];

export function connectionsFor(kind: PageKind, slug: string, lang: Lang, body = '') {
  const isProject = kind === 'projects';
  return projectConnections
    .filter(link => isProject ? link.project === slug : link.kind === kind && link.slug === slug)
    .map(link => {
      const collection: PageKind = isProject ? link.kind : 'projects';
      const target = isProject ? link.slug : link.project;
      const section = isProject ? undefined : link.section;
      const route = collection === 'paperReading' ? 'paper-reading' : collection;
      return {
        collection,
        id: lang === 'en' ? 'en/' + target : target,
        href: toLocalizedPath(`/${route}/${target}/${section ? '#' + section : ''}`, lang),
        section,
        question: link.question[lang],
      };
    })
    .filter(link => !body.includes(`](${link.href})`));
}
