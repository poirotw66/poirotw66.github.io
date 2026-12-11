import type { Lang } from '../i18n/ui';

// Development milestones, based on project history. A commit is not a release.
// For private work link to the public portfolio snapshot instead of exposing repo URLs.
const snapshot = 'https://github.com/poirotw66/poirotw66.github.io/blob/cf78893a00792fbb1c12d8d598147040688c061d/src/content/projects/';
const stage = (zh: string, en: string): Record<Lang, string> => ({ zh, en });
export const journey = [
  {
    id: 'documents', date: '2025-01-22', title: 'OCR',
    heading: stage('辨識收據，先找對欄位', 'Reading the right field'),
    story: stage(
      '整理 OCR 和 YOLO 的訓練方式時，我得把「看錯數字」和「抓錯欄位」分開。前者要看文字辨識，後者要回到版面與裁切區域。這也影響了我後來檢查檢索結果的方法。',
      'While documenting training for OCR and YOLO, I needed to separate a misread digit from a correctly read amount in the wrong field. Inspecting the crop became a useful habit when I later started debugging retrieval.'
    ),
    project: 'ocr-automation', repo: 'https://github.com/poirotw66/ocr_api',
    article: '147-gravityocr-self-speculative-decoding', paper: '38-yolo-you-only-look-once',
    decision: '159-ocr-field-normalization', lab: 'context', exercise: stage('檢查截斷後剩下哪些文字', 'Check which text survives truncation'),
  },
  {
    id: 'retrieval', date: '2026-05-13', title: 'Agentic RAG',
    heading: stage('決定何時該查文件', 'Deciding when to retrieve'),
    story: stage(
      '我在 Agentic RAG 加入規則分流。遇到「帳號被鎖」這類缺少系統名稱的問題，先請使用者說清楚。有足夠線索才做混合檢索，再用固定的 100 題比較回答品質。',
      'I added rule-based routing to Agentic RAG. “My account is locked” calls for a question about which account. With enough context I can run hybrid retrieval, then compare answer quality on a fixed set of 100 queries.'
    ),
    project: 'agentic-rag', repo: null,
    article: '85-trec-rag-2026-rag-evaluation-harness', paper: '13-bm25-wins-at-scale',
    decision: '157-rag-rule-first-routing', lab: 'hybrid', exercise: stage('調整檢索權重', 'Adjust retrieval weights'),
  },
  {
    id: 'dialogue', date: '2026-08-30', title: 'Teams Agent',
    heading: stage('補問之後，接回同一段對話', 'Keeping track across turns'),
    story: stage(
      '我把澄清與轉交接進 Teams 的對話流程。使用者同時問連線和安裝軟體，下一句可能只回答「公司入口網站」。到了 11 月，我又調整了補問時保留上下文的方式，讓另一個需求也能接著處理。',
      'I worked on clarification and handoff in Teams. Someone asking about both connectivity and software might follow up with just “the company portal.” In November I revisited how the assistant keeps context so it can still handle the other request.'
    ),
    project: 'teams-agent', repo: null,
    article: '148-opengray-agent-stop-escalation', paper: '86-loopjacking-approval-binding',
    decision: '160-teams-knowledge-publishing', lab: 'routing', exercise: stage('拆解多個意圖', 'Route a mixed request'),
  },
  {
    id: 'publishing', date: '2026-09-19', title: 'Teams Backoffice',
    heading: stage('追蹤一份文件怎麼變成回答', 'Following a revision into an answer'),
    story: stage(
      '對話端需要知道引用的是哪一版，我在後台把 FAQ 發布流程獨立出來，分開檢查編修、發布與讀回的結果。到了 12 月，評測引用也能連回 PDF 頁面，方便逐頁核對。',
      'The assistant needs to cite the right revision. I separated the FAQ publishing lifecycle so I could inspect edits, publishing and readback independently. In December I added PDF page links to evaluation citations for checking the source.'
    ),
    project: 'teams-backoffice', repo: null,
    article: '143-llm-wiki-knowledge-change-validation', paper: '78-stale-document-poisoning',
    decision: '160-teams-knowledge-publishing', lab: 'hallucination', exercise: stage('比對回答與引用', 'Compare an answer with its evidence'),
  },
  {
    id: 'platform', date: null, title: 'Enterprise AI',
    heading: stage('把驗收方法帶到下一個系統', 'Making acceptance checks reusable'),
    story: stage(
      '現在我在思考不同團隊怎麼共用一套驗收方法。拿到新流程時，除了看最後的答案，我也想知道哪一步需要人確認、怎麼追到來源，以及修改後能否重跑相同的測試。',
      'I’m exploring how teams can share acceptance checks. When reviewing a workflow, I want to know which steps need confirmation, how to find the source and whether I can replay the same tests after a change.'
    ),
    project: 'agentic-ai-platform', repo: null,
    article: '93-agentic-ai-platform-contract', paper: '49-tool-calls-workflows-fail',
    decision: '158-agent-workflow-router', lab: 'workflow', exercise: stage('逐步驗證工作流', 'Inspect each workflow step'),
  },
] as const;

export function journeySource(item: typeof journey[number], lang: Lang) {
  return item.repo ?? snapshot + (lang === 'en' ? 'en/' : '') + item.project + '.md';
}
