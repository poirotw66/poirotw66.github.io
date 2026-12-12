import { pair, page, type DeckMetadata } from '../metadata';

export default {
  order: 2,
  zh: '改一句話，還能走 FAQ 嗎？',
  en: 'Can this question skip query analysis?',
  slug: '157-rag-rule-first-routing',
  project: 'agentic-rag',
  lab: 'routing',
  topics: ['RAG', 'FAQ', 'Routing'],
  summary: pair('比較關鍵字和白名單如何分派密碼問題，再核對規則優先路由的平均延遲和 P95。', 'Route password questions by keyword or allowlist. Compare mean and P95 latency in a rule-first RAG workflow.'),
  prompt: pair('把「如何申請帳號」改成「外部人員能申請帳號嗎」。關鍵字沒變，還能直接回答嗎？', 'Change “How do I apply?” to “Can contractors apply?” Can a keyword match justify the same answer?'),
  answer: pair('申請資格可能依身分而異。先檢查規則是否涵蓋外部人員，再決定是否需要補問，並記錄實際分支。', 'Eligibility can depend on role. Check the scope of the rule before deciding whether to clarify, and log the branch taken.'),
  pages: [
    page(pair('同一個關鍵字，兩種需求。', 'One keyword. Two intentions.'),
      pair('「密碼怎麼重設」和「重設了密碼還是不能登入」都命中關鍵字，後者卻已經試過重設。', 'Both questions contain “password” and “reset”. One person wants instructions while the other has already tried them.')),
    page(pair('已經試過，還要再教一次？', 'Repeat the same advice?'),
      pair('白名單只接受幾個明確問法，讓追問交給下一步分析，避免重複原來的建議。', 'Allowlist a few explicit questions and send follow-ups to query analysis instead of repeating the instructions.')),
    page(pair('你的問句走哪條路？', 'Where will your question go?'),
      pair('在本機輸入不同問法，對照 FAQ 與一般分析分支。這裡以固定規則模擬，不會把問題送到模型。', 'Compare FAQ and query analysis by changing the wording. The example uses local rules and sends no prompt to a model.')),
    page(pair('省下的時間，量在哪裡？', 'Which latency improved?'),
      pair('開發環境直接執行固定 100 題，平均延遲從 3.630 降至 2.606 秒，P95 從 6.280 降至 5.636 秒。品質仍需另行評分。', 'Across 100 direct workflow runs in development, mean latency fell from 3.630 to 2.606 seconds and P95 from 6.280 to 5.636 seconds. Quality requires separate scoring.')),
  ],
} satisfies DeckMetadata;
