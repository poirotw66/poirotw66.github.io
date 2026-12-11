export function advancedLabs(en: boolean) {
  const t = (zh: string, eng: string) => en ? eng : zh;
  return [
    {
      id: 'vector',
      name: t('向量搜尋', 'Vector search'),
      hint: t('把查詢從「帳號」移向「連線」，看看哪篇文件的方向最接近。', 'Shift the query from account issues toward connectivity. Which document points in the closest direction?'),
      method: t('這裡手動指定文件在兩個主題上的數值。餘弦相似度等於兩向量的內積除以各自長度的乘積。同方向為 1。查詢為零向量時沒有方向，無法排名。這些座標只用來示範，沒有呼叫模型。', 'Each document has two hand-set topic coordinates. Cosine similarity divides the dot product by the product of the vector lengths. Matching directions score 1. The zero query has no direction to rank. These coordinates are illustrative and use no model.'),
      blog: '92-rag-method-foundation-reading-map', article: t('檢索方法導讀', 'Retrieval reading guide'),
      project: 'agentic-rag',
    },
    {
      id: 'hybrid',
      name: t('混合搜尋', 'Hybrid search'),
      hint: t('查詢「VPN 登入」時，逐步提高字詞權重。留意標題完全吻合的文件是哪個版本。', 'Search for “VPN login” and raise the keyword weight. Check the version of the exact title match.'),
      method: t('標題與查詢各自取不重複的中文字及英文單字，字詞分數用 Dice 係數。向量分數沿用上一個實驗的餘弦相似度。以滑桿比例乘上字詞分數，剩餘比例乘上向量分數，再將兩者相加。版本不參與計分。', 'The lexical score uses Dice on sets of Chinese characters and English words from the title and query. The vector score uses the cosine calculation above. Mix the lexical score at the selected weight and the vector score at the remaining weight. Versions do not affect this score.'),
      blog: '65-enterprise-rag-guide', article: t('企業 RAG 指南', 'Enterprise RAG guide'),
      project: 'agentic-rag',
    },
    {
      id: 'reranker',
      name: t('候選文件重排', 'Reranking'),
      hint: t('先用現行版本重排，再把候選數縮到一篇。重排還能救回被排除的文件嗎？', 'Favor the current edition, then shrink the candidate pool to one. Can reranking recover a missing document?'),
      method: t('先用 70% 字詞和 30% 向量分數取前 N 篇。第二輪依版本吻合與否給 1 或 0 分，再依指定權重和初分混合。這是規則重排示範，只能改變候選清單內的順序。版本吻合也無法保證內容回答了問題。', 'Retrieve N titles with 70% lexical and 30% vector weight. A matching edition scores 1 in the second pass, any other scores 0. Blend this edition score with the initial score at the chosen weight. This rule can only reorder retrieved candidates. Even a matching edition may not answer the question.'),
      blog: '160-teams-knowledge-publishing', article: t('追查舊版 FAQ', 'Tracing stale FAQs'),
      project: 'teams-backoffice',
    },
    {
      id: 'context',
      name: t('上下文視窗', 'Context window'),
      hint: t('保留相同的輸出空間，切換保留順序。先被截斷的是聊天紀錄還是引用資料？', 'Keep the output reserve fixed and change the priority. Which gets truncated first, history or evidence?'),
      method: t('視窗先扣除預留輸出與固定的 128 個 Token（指令和問題）。剩下的空間依優先順序裝入兩組內容，超出時從低優先的部分開始截斷。這裡使用指定的 Token 數，各模型的切詞方式與截斷策略可能不同。', 'Reserve space for output and 128 tokens for instructions and the question. Fill the remaining budget in priority order, cutting lower-priority material first. These are supplied token counts. Tokenizers and truncation policies vary by model.'),
      blog: '71-context-engineering-claude-5', article: t('上下文工程', 'Context engineering'),
      project: 'teams-agent',
    },
    {
      id: 'workflow',
      name: t('Agent 工作流程', 'Agent workflow'),
      hint: t('逐步執行同一個請求。查不到答案時，改變使用者的回覆，觀察工單是否成立。', 'Step through one request. When the search fails, change the reply to see whether the agent opens a ticket.'),
      method: t('範例用固定規則依序檢查問題是否清楚、文件是否適用、使用者是否明確同意。只有最後一項得到肯定回覆且找不到適用文件，才會產生一張模擬工單。按鈕只改變此頁的演示進度。', 'Fixed rules check request clarity, evidence and explicit consent in order. A mock ticket requires a clear request, no matching guide and explicit approval. The controls only advance this local simulation.'),
      blog: '158-agent-workflow-router', article: t('誰負責路由與回覆？', 'Routing and replies'),
      project: 'teams-agent',
    },
    {
      id: 'hallucination',
      name: t('幻覺與引用核對', 'Hallucination check'),
      hint: t('逐句比對回答和引用。移除一份來源，觀察「找不到證據」和「來源明確反駁」的差異。', 'Compare each claim with its citations. Remove a source and distinguish missing evidence from a contradiction.'),
      method: t('每句範例都標註一個欄位和一個值。與已勾選來源的同欄位比對，相同算支持、不同算矛盾、缺欄位算證據不足。支持率是獲支持句數除以總句數。這不是自由文字判讀器，缺證據也不能斷定敘述為假。', 'Each sample claim has a field and a value. A matching cited value supports it, a different value contradicts it, and an absent field leaves it unverified. Support rate is supported claims divided by all claims. This exercise uses annotated examples. Missing evidence cannot establish that a claim is false.'),
      blog: '85-trec-rag-2026-rag-evaluation-harness', article: t('如何評估 RAG？', 'Evaluating RAG'),
      project: 'teams-backoffice',
    },
  ] as const;
}
