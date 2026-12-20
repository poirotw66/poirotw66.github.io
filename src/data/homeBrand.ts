import { projectResults } from './projectEvidence.ts';
import type { Lang } from '../i18n/ui';

export const HOME_CASE_STUDY_SLUGS = [
  'agentic-rag',
  'ocr-automation',
  'agentic-ai-platform',
] as const;

/** Engineering lane's platform trilogy (runtime → governance → contract). */
export const HOME_FEATURED_BLOG_SLUGS = [
  '38-financial-genai-platform-engineering',
  '39-enterprise-agentic-ai-governance',
  '93-agentic-ai-platform-contract',
] as const;

/** Evergreen introductions, independent of the automatically selected latest posts. */
export const HOME_READER_PICKS = [
  {
    slug: '64-ai-agent-guide',
    reason: { zh: '先建立全貌：Agent 如何連起工具、記憶、評測與上線。', en: 'Build the big picture: how agents connect tools, memory, evaluation, and production.' },
  },
  {
    slug: '65-enterprise-rag-guide',
    reason: { zh: '從檢索走到可靠回答，理解企業 RAG 的架構與取捨。', en: 'Follow retrieval through to reliable answers and the trade-offs in enterprise RAG.' },
  },
  {
    slug: '63-langchain-openwiki',
    reason: { zh: '看一次動手做的過程：安裝、更新、中斷續跑，以及哪些結果還要驗證。', en: 'Follow a hands-on workflow: setup, updates, interrupted runs, and what still needs verification.' },
  },
] as const;

/** Blog /blog engineering lane curation: trilogy first, then reading-map follow-ups. */
export const ENGINEERING_PICKS = [
  ...HOME_FEATURED_BLOG_SLUGS,
  '91-agent-method-foundation-reading-map',
  '92-rag-method-foundation-reading-map',
] as const;

export type HomeCaseStudySlug = (typeof HOME_CASE_STUDY_SLUGS)[number];

export type HomeCaseStudyDetail = Readonly<{
  problem: string;
  solution: string;
  result: string;
  evidence: string;
  role: string;
}>;

export const homeCaseStudyDetails: Record<
  Lang,
  Record<HomeCaseStudySlug, HomeCaseStudyDetail>
> = {
  zh: {
    'agentic-rag': {
      problem: '企業文件格式混雜、使用者問法不穩定，傳統 RAG 容易檢索失準或漏掉關鍵步驟。',
      solution: '以 LangGraph 建立受控流程，結合 Rule-first 路由、混合檢索、上下文驗證與重試。',
      result: `${projectResults.accuracy.version} 加權準確率 ${projectResults.accuracy.value}。後續 rule-first 平均延遲 ${projectResults.latency.value}。`,
      evidence: '固定 100 題 benchmark；品質與延遲來自不同階段評測，詳見案例限制說明。',
      role: '系統架構、檢索與評測流程、API 與部署設計。',
    },
    'ocr-automation': {
      problem: '多家醫院收據版型、表格與掃描品質不同，人工鍵入耗時且難以串接下游系統。',
      solution: '整合影像校正、YOLO 區塊偵測、PaddleOCR 與醫院專屬欄位正規化。',
      result: `將 ${projectResults.formats.value} 家醫院的收據格式轉成一致的 JSON。`,
      evidence: '用實際收據驗證辨識結果。遇到解析度低或版型特殊的收據，就交由人工複核。',
      role: '端對端 OCR 管線、欄位正規化與 API 輸出設計。',
    },
    'agentic-ai-platform': {
      problem: '單一 LINE 入口同時承接 RAG、查證、新聞、圖像與網頁任務，流程容易失控。',
      solution: '使用 Gemini 判斷意圖，透過 n8n 將請求路由至模組化子流程並統一回覆格式。',
      result: `一個主流程分派任務到 ${projectResults.subflows.value} 個可獨立維護的子流程。`,
      evidence: '工作流示意圖呈現分工，涵蓋 RAG、查證、新聞、圖像與網頁任務。',
      role: '工作流架構、意圖路由、模組整合與 LINE 交付流程。',
    },
  },
  en: {
    'agentic-rag': {
      problem: 'Mixed enterprise documents and unstable user phrasing made conventional RAG miss or mis-rank critical instructions.',
      solution: 'Built a controlled LangGraph workflow with rule-first routing, hybrid retrieval, context validation, and retries.',
      result: `${projectResults.accuracy.version} weighted accuracy reached ${projectResults.accuracy.value}. A later rule-first run averaged ${projectResults.latency.value}.`,
      evidence: 'Fixed 100-query benchmark; quality and latency are from separate evaluation phases.',
      role: 'System architecture, retrieval and evaluation workflow, API, and deployment design.',
    },
    'ocr-automation': {
      problem: 'Hospital receipts vary by layout, tables, and scan quality, making manual entry slow and downstream integration brittle.',
      solution: 'Combined image correction, YOLO region detection, PaddleOCR, and hospital-specific field normalization.',
      result: `Normalized formats from ${projectResults.formats.value} hospitals into API-ready JSON.`,
      evidence: 'Validated on real receipt layouts, with manual review retained for low-resolution and exceptional formats.',
      role: 'End-to-end OCR pipeline, field normalization, and API output design.',
    },
    'agentic-ai-platform': {
      problem: 'One LINE entry point had to handle RAG, fact-checking, news, images, and web tasks without becoming one fragile flow.',
      solution: 'Used Gemini intent routing and n8n to dispatch requests to modular subflows with consistent response formatting.',
      result: `One workflow routes tasks to ${projectResults.subflows.value} independently maintained subflows.`,
      evidence: 'Workflow diagrams covering RAG, verification, news, image, and web tasks.',
      role: 'Workflow architecture, intent routing, module integration, and LINE delivery.',
    },
  },
};
