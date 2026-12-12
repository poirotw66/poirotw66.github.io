import { pair, page, type DeckMetadata } from '../metadata';

export default {
  order: 4,
  zh: '新版 FAQ，舊答案？',
  en: 'New FAQ, old answer?',
  slug: '160-teams-knowledge-publishing',
  project: 'teams-backoffice',
  lab: 'context',
  topics: ['Teams', 'FAQ'],
  summary: pair('切換發布版本、問法和對話歷史，找出舊信箱從哪裡回來。', 'Change the release, query and history to trace a retired email address.'),
  prompt: pair('已經發布表單，助理為什麼還叫人寄信？', 'The form is live. Why does the assistant still suggest email?'),
  answer: pair('先看檢索版本，再用相同問題開新對話，檢查舊回答是否影響了這一輪。','Check the retrieved revision, then repeat the question in a fresh chat to isolate prior answers.'),
  pages: [
    page(pair('哪一版已發布？','Which version is live?'), pair('草稿 v2 改用表單。發布前，對話只能讀到 v1 的寄信說明。','Draft v2 introduces a form. Until publication, the reader sees v1 email instructions.')),
    page(pair('換個問法','Change the wording'), pair('模擬索引同時保留兩版。舊問法命中 v1，表單問法命中 v2。','Both revisions remain searchable here. Email wording finds v1 and form wording finds v2.')),
    page(pair('換個對話','Start a fresh chat'), pair('固定取回 v2。只有舊對話還提到寄信，先核對歷史訊息。','Hold retrieval at v2. Only the old chat mentions email, so inspect its history.')),
    page(pair('能結案了嗎？','Ready to close?'), pair('驗收時同時核對動作和引用。填表卻引用 v1 仍要重查。','Check both action and citation. A form answer citing v1 still fails.')),
  ],
} satisfies DeckMetadata;
