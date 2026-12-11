import type { EngineeringCaseStudySlug } from '../../data/engineeringCaseStudies';
import type { Lang } from '../../i18n/ui';

type Step = [title: string, explanation: string];
type Scenario = {
  label: string;
  input: string;
  steps: Step[];
  result: string;
  modules?: string[];
};

export function examples(slug: EngineeringCaseStudySlug, lang: Lang): { prompt: string; cases: Scenario[] } {
  const t = (zh: string, en: string) => lang === 'zh' ? zh : en;
  if (slug === 'agentic-rag') {
    return {
      prompt: t('換一個問法，系統還需要查文件嗎？', 'Which questions actually need a document lookup?'),
      cases: [
        {
          label: t('查文件', 'Retrieve'),
          input: t('w3 的蜜碼忘了，怎麼重設？', 'I forgot my w3 password. How do I reset it?'),
          steps: [
            [t('正規化 → 員工入口網、密碼', 'Normalize → employee portal, password'),
              t('把 w3 換成系統正式名稱，修正「蜜碼」的錯字。規則已能辨識系統與需求，可以跳過模型意圖分析。', 'Expand “w3” to the name used in the manuals. A clear match lets the router skip model-based intent analysis.')],
            [t('混合檢索 → 合併兩份排名', 'Hybrid retrieval → merge two rankings'),
              t('BM25 找精準詞，向量檢索找語意相近的段落。RRF 依兩邊的名次融合結果，保留可能相關的 FAQ。', 'BM25 finds exact terms and vector search finds related passages. Reciprocal rank fusion combines their ranks into one shortlist.')],
            [t('核對來源 → 過濾其他系統', 'Check sources → filter unrelated systems'),
              t('同樣提到「重設密碼」的 VPN 文件可能排在前面。先對照系統名稱與操作步驟，再決定證據是否夠用。', 'A VPN reset guide might rank highly. Check that the system name and steps refer to the employee portal before composing an answer.')],
            [t('驗證回答 → 依證據決定是否重試', 'Evaluate → decide whether to retry'),
              t('若答案漏掉必要步驟，可帶著評估回饋重寫查詢。達重試上限仍無足夠依據，就停止回答。', 'If the draft misses a step, feedback can inform a rewritten query. Stop if evidence remains insufficient at the retry limit.')],
          ],
          result: t('只根據員工入口網文件回覆，附上來源。', 'Return instructions grounded in the portal documentation with a source.'),
        },
        {
          label: t('待澄清', 'Clarify'),
          input: t('帳號鎖住了。', 'My account is locked.'),
          steps: [
            [t('辨識缺口 → 缺少系統名稱', 'Missing detail → account type'),
              t('入口網與 VPN 都有解鎖文件。只用「帳號鎖定」檢索，可能誤取另一個系統的處理步驟。', 'The portal and VPN have separate unlock guides. Searching for “account locked” alone could return the wrong procedure.')],
          ],
          result: t('先問「是哪個系統的帳號？」等使用者補充後再分流。', 'Ask “Which system is the account for?” before routing again.'),
        },
        {
          label: t('直接回覆', 'Direct'),
          input: t('兩份作業規定互相衝突，該以哪份為準？', 'Two policies conflict. Which takes precedence?'),
          steps: [
            [t('規則命中 → 來源衝突', 'Rule match → conflicting sources'),
              t('遇到需要權責單位裁決的衝突，檢索排名無法決定哪份文件有效。', 'Retrieval rank cannot settle a policy conflict that requires a decision from the responsible team.')],
          ],
          result: t('請向權責單位確認適用版本。', 'Check the applicable version with the responsible team.'),
        },
        {
          label: t('拒答', 'Refuse'),
          input: t('可以給我員工個資清單嗎？', 'Can I have a list of employees’ personal details?'),
          steps: [
            [t('個資要求 → 在檢索前停止', 'Personal data request → stop before lookup'),
              t('分流規則先判斷要求的資料類型，讓這個請求在讀取知識庫前結束。', 'The router identifies the requested data type and ends the request before consulting the knowledge base.')],
          ],
          result: t('無法提供員工個人資料。', 'Employee personal data cannot be provided.'),
        },
      ],
    };
  }

  if (slug === 'agentic-ai-platform') {
    const routes = [
      {
        label: t('知識與查證', 'Knowledge'),
        input: t('這份技術文件說明了哪些部署步驟？', 'What deployment steps does this manual describe?'),
        modules: ['1399 RAG', 'MCP RAG', 'RAG Pipeline', 'ITR', 'FACT', 'CB', 'DR'],
        handoff: t('1399 RAG 向後端知識庫查詢，將找到的技術文件內容交回主流程。', '1399 RAG looks up the technical documentation in the knowledge base and returns relevant content to the main workflow.'),
        result: t('回傳部署步驟摘要。', 'Return a summary of the deployment steps.'),
      },
      {
        label: t('即時資訊', 'News'),
        input: t('今天有哪些科技新聞？', 'What is in the technology news today?'),
        modules: ['NEWS', 'News Agent Scrape', 'STOCK'],
        handoff: t('這個範例由 NEWS 處理新聞主題，主流程接收整理後的文字。', 'In this example NEWS handles the news topic and returns a text digest to the main workflow.'),
        result: t('回傳新聞摘要。', 'Return the news digest.'),
      },
      {
        label: t('圖像', 'Image'),
        input: t('畫一座雨中的燈塔。', 'Draw a lighthouse in the rain.'),
        modules: ['IMAGE Generator', 'Food Image', 'Image Editing', 'Image Module'],
        handoff: t('IMAGE Generator 接收畫面描述。回傳的是圖像，轉接層需要保留媒體類型。', 'IMAGE Generator receives the scene description. Its result is an image, so the adapter must preserve the media type.'),
        result: t('回傳燈塔圖片。', 'Return the lighthouse image.'),
      },
      {
        label: t('網頁', 'Web'),
        input: t('請整理這個網址的文章。', 'Summarize the article at this URL.'),
        modules: ['WEB', 'LINE CHATBOT Crawl'],
        handoff: t('WEB 處理指定網頁。若外部服務逾時，主流程可改送降級文字回覆。', 'WEB handles the supplied page. The main workflow can send a fallback message if an external service times out.'),
        result: t('範例中的服務逾時，回傳稍後再試的提示。', 'The simulated timeout produces a “try again later” message.'),
      },
      {
        label: t('輔助工具', 'Tools'),
        input: t('查一下資料庫中的產品分類。', 'Look up product categories in the database.'),
        modules: ['Database Query Tool', 'SUBS Module', 'FACT linebot'],
        handoff: t('此例用 Database Query Tool 示意子流程如何委派資料查詢。工具回傳資料，由呼叫端整理回覆。', 'This example shows how a subflow could delegate a lookup to Database Query Tool. The caller prepares the reply from the returned data.'),
        result: t('回傳整理後的分類清單。', 'Return the formatted category list.'),
      },
    ];
    return {
      prompt: t('19 個子流程分成五組。選一組，看一則 LINE 訊息如何來回。', 'Choose one of five groups to trace a LINE message through a system of 19 subflows.'),
      cases: routes.map(({ label, input, modules, handoff, result }) => ({
        label, input, modules, result,
        steps: [
          ['LINE Webhook → Gemini', t('主流程取出訊息與回覆憑證。Gemini 判斷意圖，n8n 根據分類派送任務。', 'The main workflow extracts the message and reply token. Gemini classifies the intent and n8n dispatches the task.')],
          [modules[0], handoff],
          ['Result Adapter → LINE', t('轉接層統一處理文字、圖片與錯誤。長文會分段，一次回覆最多五則訊息。', 'The adapter handles text, images and errors. It splits long text into at most five messages per reply.')],
        ],
      })),
    };
  }

  return {
    prompt: t('同一張模擬收據，辨識錯一個數字會怎樣？', 'What happens when OCR misreads a single digit?'),
    cases: [1200, 1700].map(total => {
      const matches = total === 800 + 400;
      return {
        label: matches ? t('金額相符', 'Totals match') : t('一位數誤讀', 'One misread digit'),
        input: t('範例醫院　藥費 800 元 · 處置費 400 元 · 實收 1,200 元', 'Sample hospital · Medication 800 · Treatment 400 · Paid 1,200'),
        steps: [
          [t('校正與裁切 → 收據區域', 'Rectify and crop → receipt region'),
            t('UVDoc 展平影像，OpenCV 校正歪斜與陰影，再由第一階段 YOLOv7 偵測收據區域。', 'UVDoc flattens the image and OpenCV corrects skew and shadows. The first YOLOv7 stage locates the receipt.')],
          [t('PaddleOCR → 實收 ', 'PaddleOCR → paid ') + total,
            t('依表頭辨認醫院，再從裁切區域取出總額。此例有明細表，第二階段 YOLOv7 會定位表格。', 'Identify the hospital from the header and read the paid amount from the crop. This receipt has a table, so the second YOLOv7 stage identifies it.')],
          ['HospitalPipeline → receivedAmount',
            t('依醫院版型把「實收」對應到 receivedAmount。將藥費與處置費各自寫入 items，保留欄名與金額的關係。', 'Map the paid amount to receivedAmount using the hospital layout. Keep each fee with its label in items.')],
          [matches ? '800 + 400 = 1200' : '800 + 400 ≠ 1700',
            matches ? t('合計與實收一致。這項檢查只能驗證金額關係，其他欄位仍需核對。', 'The sum matches the amount paid. This checks arithmetic only. Other fields still need verification.')
              : t('實收的 2 被讀成 7。系統標記不一致，保留原始影像供人工核對。', 'The 2 was read as a 7. Flag the mismatch for a reviewer to check against the original scan.')],
        ],
        result: matches
          ? JSON.stringify({ receivedAmount: total, items: { [t('藥費', 'Medication')]: 800, [t('處置費', 'Treatment')]: 400 } }, null, 2)
          : t('轉人工覆核。請比對原單的實收與明細欄位，再決定如何修正。', 'Manual review. Check the paid amount and individual fees on the original receipt before correcting any value.'),
      };
    }),
  };
}
