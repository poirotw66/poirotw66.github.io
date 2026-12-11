import { projectResults } from './projectEvidence';
import type { Lang } from '../i18n/ui';

export function learningPaths(lang: Lang) {
  const t = (zh: string, en: string) => lang === 'zh' ? zh : en;
  return [
    {
      id: 'ai-agent', name: 'AI Agent',
      question: t('怎麼把一項任務拆給多個工具？', 'How should an agent divide a task across tools?'),
      steps: [
        ['/blog/64-ai-agent-guide/', t('從 Agent 架構看一次任務如何執行', 'Trace a task through an agent architecture')],
        ['/blog/34-model-context-protocol-mcp/', t('用 MCP 描述工具與輸入', 'Describe tools and inputs with MCP')],
        ['/paper-reading/83-agents-are-systems-not-models-agentic-evaluation/', t('分辨模型與整套系統對評測的影響', 'Separate model effects from system effects in evaluation')],
        ['/projects/agentic-ai-platform/', t(`看 LINE Chatbot 如何分派到 ${projectResults.subflows.value} 個子流程`, `See how a LINE chatbot routes work to ${projectResults.subflows.value} subflows`)],
      ],
    },
    {
      id: 'enterprise-rag', name: 'Enterprise RAG',
      question: t('答案出錯時，怎麼找出證據在哪一步遺失？', 'When an answer is wrong, where did the pipeline lose the evidence?'),
      steps: [
        ['/blog/65-enterprise-rag-guide/', t('畫出從查詢到回答的檢索流程', 'Map the retrieval pipeline from query to answer')],
        ['/paper-reading/07-graphrag-vs-rag/', t('比較圖檢索與一般 RAG 適合的問題', 'Compare the questions GraphRAG and RAG can handle')],
        ['/paper-reading/57-agentic-rag-causal-failure-attribution/', t('追查一次錯誤如何傳到後續步驟', 'Trace how one error propagates across steps')],
        ['/projects/agentic-rag/#case-evaluation', t('檢視 100 題評測如何計算加權準確率', 'Inspect weighted accuracy on a 100-query benchmark')],
      ],
    },
    {
      id: 'ai-platform-governance', name: t('AI 平台治理', 'AI platform governance'),
      question: t('Agent 執行前誰能授權，事後又能查到什麼？', 'Who approves an action and what can reviewers verify later?'),
      steps: [
        ['/blog/39-enterprise-agentic-ai-governance/', t('辨認企業平台的控制面與責任分工', 'Identify the control plane and who owns each decision')],
        ['/blog/151-agent-credentials-and-network-boundaries/', t('拆開任務、帳號與網路權限', 'Distinguish task, account and network permissions')],
        ['/paper-reading/77-llm-agents-can-easily-tamper-with-traces/', t('判斷執行紀錄能證明什麼', 'Examine what execution traces can prove')],
        ['/projects/agentic-ai-platform/#case-design', t('用工作流架構圖檢查各個交接點', 'Review handoffs in a workflow diagram')],
      ],
    },
    {
      id: 'document-intelligence', name: t('文件智能', 'Document intelligence'),
      question: t('掃描文件變成可查詢資料，要保留哪些結構？', 'What structure should survive when a scan becomes searchable?'),
      steps: [
        ['/blog/147-gravityocr-self-speculative-decoding/', t('分開量測 OCR 解碼與整頁處理時間', 'Measure OCR decoding and full-page latency separately')],
        ['/paper-reading/03-rag-anything/', t('看 RAG-Anything 如何連結文字、表格與圖片', 'Connect text, tables and figures with RAG-Anything')],
        ['/paper-reading/48-vikingrag-structured-document-retrieval/', t('用 VikingRAG 檢查章節結構的價值', 'Assess the value of section structure with VikingRAG')],
        ['/projects/ocr-automation/', t('從醫院收據擷取欄位並輸出 JSON', 'Extract hospital receipt fields into JSON')],
      ],
    },
  ];
}
