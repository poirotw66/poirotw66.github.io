import type { Lang } from '../../i18n/ui';
import type { ReplayProject } from '../../utils/caseReplay';

export function replayCopy(project: ReplayProject, lang: Lang) {
  const t = (zh: string, en: string) => lang === 'zh' ? zh : en;
  if (project === 'agentic-rag') return {
    nodes: [
      [t('問題', 'Query'), t('「要寄到哪裡」保留舊說法。若只問「在哪裡」，連要申請什麼都不清楚。', 'The old question still mentions email. “Where?” alone gives no subject.')],
      [t('分流', 'Route'), t('缺主詞先補問。明確的表單問題可直接查 FAQ，舊問法留給混合檢索。', 'Ask for missing context. Look up a clear form request directly and route the old wording to hybrid search.')],
      [t('檢索', 'Retrieve'), t('正式設計結合 BM25 和向量排名。這裡用固定命中模擬索引落後，觀察兩個問法是否指向同一版。', 'The design combines BM25 and vector rankings. Fixed matches here simulate a stale index for one wording.')],
      [t('核對', 'Check'), t('先比對檢索版本和發布版本，再看回答有沒有沿用舊說法。', 'Compare the retrieved revision with the published one, then check the answer for obsolete instructions.')],
    ],
    compare: [
      [t('每題都做模型分析', 'Model routing for every query'), t('規則優先，模糊時再用模型', 'Rules first, model fallback'), t('高信心問題少一次模型呼叫。每條捷徑都要用邊界題重測，避免本該補問時直接作答。', 'Confident matches save a model call. Test near misses so shortcuts still request missing details.')],
      [t('只用向量', 'Vectors alone'), t('BM25 與向量並行，用 RRF 融合', 'BM25 and vectors with RRF'), t('可保留精確用詞。兩份索引若更新不同步，就要分別追查來源版本。', 'Exact terms survive ranking. Two indexes require independent revision checks.')],
    ],
    failure: t('曾經有 API 文件的空白篩選範例排除了 BM25 候選。修正前處理後，我會再查一次專有名詞，比較有無篩選條件的候選清單。', 'An empty API example filter once suppressed BM25 hits. After normalizing the filter, rerun the same exact-term query with and without the placeholder and compare candidates.'),
    milestones: [],
    lab: 'hybrid',
  };
  if (project === 'teams-agent') return {
    nodes: [
      ['Teams', t('同一句話可有多個需求。把「無法連線」和「安裝軟體」拆開，才知道是哪一件還缺資料。', 'Split a connection issue from an installation request so each can retain its own missing details.')],
      [t('判斷意圖', 'Intent'), t('先檢查資訊是否足夠。追問時要保留尚未處理的需求。', 'Check for missing context and keep other requests pending during clarification.')],
      [t('查找依據', 'Evidence'), t('先比對 FAQ，再試混合檢索。核對回答中的動作是否符合引用原文。', 'Try FAQ lookup before hybrid retrieval. Check that the action matches the cited text.')],
      [t('回覆或轉單', 'Handoff'), t('有來源就附在回答旁，查無依據才詢問是否轉單。選擇「先不用」應留下零張工單。', 'Show the source when available. Ask before a handoff if evidence is missing. Declining must leave zero tickets.')],
    ],
    compare: [
      [t('整句查詢', 'One combined query'), t('依意圖分開處理', 'Split by intent'), t('同一句能分別補問，但每輪都得記住哪些需求尚未完成。', 'Requests can be clarified separately, at the cost of retaining pending items across turns.')],
      [t('未命中就自動轉單', 'Auto-create on a miss'), t('確認後才模擬建單', 'Require confirmation'), t('多一次往返，換來取消的機會。驗收要檢查工單筆數。', 'One extra turn gives the user a chance to cancel. Check the ticket count after each reply.')],
    ],
    failure: t('假設引用已指向表單，回答卻仍建議寄信。先以相同問法另開對話，若只有原對話失敗，就檢查保留的歷史訊息。', 'Suppose the citation points to the form but the reply still suggests email. Repeat the question in a fresh thread. If only the original fails, inspect retained messages.'),
    milestones: [
      ['2026-08', t('整理補問與轉單流程', 'Refine clarification and handoff steps')],
      ['2026-11', t('補問時保留原問題的上下文', 'Preserve the original context during clarification')],
      ['2026-12', t('讓回答引用原始 PDF 頁面', 'Cite original PDF pages in answers')],
    ],
    lab: 'workflow',
  };
  return {
    nodes: [
      [t('編修', 'Edit'), t('維護者把 FAQ 從「寄信」改成「填表」。在編輯器比對前後兩版。', 'Compare the old email instructions with the new form in the editor.')],
      [t('發布工作', 'Publish'), t('背景工作要讀到剛才修訂的版本。工作完成後讀回發布結果。', 'The worker needs the edited revision. Read back what it actually published.')],
      ['Teams Agent', t('在全新對話用新舊兩種問法查詢，逐一記下引用版本。', 'Ask both versions of the question in fresh threads and record each citation.')],
      [t('回歸測試', 'Retest'), t('重跑原對話。確認兩個問法和既有對話都建議填表，才接受更新。', 'Replay the original thread. Accept the change only if both phrasings and the existing thread all point to the form.')],
    ],
    compare: [
      [t('對話服務兼管編輯', 'One service for chat and editing'), t('營運後台獨立維護', 'Separate operations service'), t('編輯流程可單獨變更。升級共用核心時，兩端仍要重測相容性。', 'Editing can change independently. Retest both sides whenever the shared core changes.')],
      [t('只看發布工作狀態', 'Job status alone'), t('回到對話端核對來源', 'Verify citations through chat'), t('額外執行查詢，可找出「發布成功但仍引用舊版」的情況。', 'Extra queries expose stale citations even after a successful job.')],
    ],
    failure: t('假設舊問法找到寄信說明，新問法卻找到表單。先比對兩次檢索的版本。若不同，重建落後的索引，再用原句驗收。', 'Suppose only the old wording retrieves email instructions. Compare the retrieved revisions. If they differ, refresh the lagging index and rerun the original queries.'),
    milestones: [
      ['2026-08', t('知識入口串起草稿與發布', 'Connect drafts to publishing in the knowledge portal')],
      ['2026-09', t('抽出 FAQ 的狀態轉換與發布流程', 'Isolate FAQ transitions and publishing logic')],
      ['2026-12', t('從評測結果連回引用的 PDF 頁面', 'Link evaluation results to cited PDF pages')],
    ],
    lab: 'hallucination',
  };
}
