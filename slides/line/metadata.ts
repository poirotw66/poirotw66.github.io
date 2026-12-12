import { pair, page, type DeckMetadata } from '../metadata';

export default {
  order: 3,
  zh: '一則 LINE 訊息的旅程',
  en: 'The journey of a LINE message',
  slug: '158-agent-workflow-router',
  project: 'agentic-ai-platform',
  lab: 'workflow',
  topics: ['LINE', 'n8n', 'Agent'],
  summary: pair('從 LINE 的一則新聞開始，跟著 n8n 子流程看任務路由、長文分段與空值備援。', 'Trace a LINE request through n8n. Try different tasks, long replies and empty results.'),
  prompt: pair('意圖分流正確，子流程卻傳回空字串。使用者看見什麼？', 'The router chose the correct workflow, but it returned an empty string. What reaches the user?'),
  answer: pair('檢查共用轉接器對空結果的處理，再從訊息端驗收。工作執行成功只證明流程跑完。', 'Inspect the shared adapter’s empty-result handling, then verify the actual message. A completed run only tells us that execution ended.'),
  pages: [
    page(pair('同一段新聞，交給誰？', 'Same story, different requests'),
      pair('「整理」和「查證」針對同一則新聞，前者要摘要，後者要確認來源。', 'The same story can prompt a request for a summary or a request to verify the source.')),
    page(pair('三條路，一個出口。', 'Three paths. One way out.'),
      pair('從 19 個子流程取三例。整理、查證、查文件各自執行，回覆都交給共用轉接器。', 'Three of the 19 subflows handle summaries, verification and document search. All send replies through one adapter.')),
    page(pair('長文怎麼送回聊天室？', 'How does a long reply fit?'),
      pair('在分段示範中，長回覆超過五段時，多出的內容會併入第五則訊息。', 'In this example the adapter merges overflow into the fifth message when a long reply exceeds five parts.')),
    page(pair('工作成功，聊天室卻空白？', 'Success, but no reply?'),
      pair('空結果可能讓聊天室收不到訊息。試著啟用備援回覆，再確認每個任務的輸出。', 'An empty result can leave the chat silent. Enable the fallback message and verify delivery for each task.')),
  ],
} satisfies DeckMetadata;
