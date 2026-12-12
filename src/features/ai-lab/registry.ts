import type { Lang } from '../../i18n/ui';
import { advancedLabs } from '../../data/advancedLabs.ts';

export function experiments(lang: Lang) {
  const en = lang === 'en';
  const t = (zh: string, eng: string) => en ? eng : zh;
  const basics = [
    ['retrieval', t('RAG 檢索', 'RAG retrieval'), t('把每段從一句改成三句，觀察哪一段升到第一名。', 'Change the chunk size from one sentence to three. Which passage moves into first place?')],
    ['routing', t('Agent 路由', 'Agent routing'), t('在同一則訊息裡加上「安裝軟體」，看系統多分出哪個任務。', 'Add “install software” to the same message and watch a new branch appear.')],
    ['evaluation', t('評測計算機', 'Evaluation'), t('先看部分正確的給分如何影響總分，再改變文件順序比較排名指標。', 'Change partial credit to see its effect on accuracy. Then reorder the documents to compare ranking metrics.')],
    ['cost', t('Token 成本', 'Token cost'), t('比較兩組假設單價。調整快取比例，看看兩個模型每月相差多少。', 'Compare two hypothetical price schedules. Adjust the cached share to see the monthly difference.')],
  ];
  const readings = [
    ['07-agentic-rag', t('Agentic RAG 原理', 'How Agentic RAG works')],
    ['157-rag-rule-first-routing', t('何時先用規則？', 'When to use rules first')],
    ['85-trec-rag-2026-rag-evaluation-harness', t('檢索評測設計', 'Designing retrieval tests')],
    ['94-llm-api-pricing-inference-cost', t('推論成本拆解', 'Inference cost breakdown')],
  ];
  return [
    ...basics.map(([id,name,hint],index) => ({
      id, name, hint, blog: readings[index][0], article: readings[index][1],
      project: id==='routing'?'teams-agent':'agentic-rag', method: '',
    })),
    ...advancedLabs(en),
  ];
}
