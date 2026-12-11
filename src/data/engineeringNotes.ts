// Newest first. Stable IDs are used in search and direct links.
export const notes = [
  {
    id:'old-query', date:'2026-12-12', topic:'Teams Backoffice', project:'teams-backoffice', article:'160-teams-knowledge-publishing', term:'rag',
    zh:['文件發布後，我會先問舊問題',
      '假設 IT 申請剛從寄信改成填表，驗收時很容易只問「表單在哪裡？」。但真正還記得舊流程的人，多半會問「要寄到哪個信箱？」。這句話裡沒有表單兩個字，正好用來測試舊用語能不能找到新入口。',
      '我會把兩句話各開一個新對話測試，記下引用段落和文件版本，再回到更新前的對話重問一次。如果只有舊對話答錯，就先看歷史訊息有沒有把回答帶回舊流程。要是兩邊都引用舊段落，下一步才是核對發布工作收到的修訂。這是驗收範例，沒有使用真實工單。'],
    en:['After publishing, ask the old question first',
      'Imagine moving IT requests from email to a form. Asking “Where is the form?” makes the new instructions easy to find. Someone who remembers the old process will ask “Which address do I send this to?” Keep that question precisely because it never mentions a form.',
      'Try both questions in fresh conversations, record the cited passages and revisions, then repeat the test in an older thread. If only the old thread fails, inspect the conversation history. If both cite the old passage, check which revision the publishing job received. This acceptance example uses no real tickets.'],
  },
  {
    id:'pending-intent', date:'2026-12-12', topic:'Teams Agent', project:'teams-agent', article:'160-teams-knowledge-publishing', term:'routing',
    zh:['補問之後，另一個需求還在嗎？',
      '「公司網站打不開，還想裝軟體。」這句話裡有兩件事。助理問是哪個網站，使用者只回「公司入口」。如果驗收只看下一句回答，助理只要接著排查連線就像是通過了。這時我會多看一眼，安裝需求被放到哪裡去了？',
      '我的測試表會留三欄，分別寫目前處理的問題、還在等的需求，以及使用者允許執行的動作。下一輪加入「先不用了」，再確認模擬工單沒有增加。這樣即使最後一句答得很自然，也能看出系統是否遺忘待辦，或把使用者補充的資訊當成授權。'],
    en:['What happened to the other request?',
      '“The company site is down. I also need software installed.” Asked which site, the user replies “The portal.” A plausible network troubleshooting response might pass a one-turn test. Where did the installation request go?',
      'I keep three columns in this test: active question, pending work and authorized actions. Add “Never mind” and check that the simulated ticket count stays put. Those columns expose a forgotten task or a clarification confused with consent, even if the reply reads beautifully.'],
  },
  {
    id:'two-fives', date:'2026-12-12', topic:'OCR', project:'ocr-automation', article:'159-ocr-field-normalization', term:'ocr',
    zh:['讓一張會通過的收據測試失敗',
      '做欄位抽取時，只有一行明細的收據很容易給人信心。檢查費五百，實收也剛好五百。就算程式一直抓第一個數字，檢查實收金額的測試還是會亮綠燈。這時換一張掃描得更清楚的圖片，也回答不了欄位有沒有對上。',
      '我會保留原本的總額，把明細拆成三百和兩百，然後分別檢查裁切區域、辨識文字和最後的欄位。如果實收跟著變成三百，就知道該往哪裡追。再留一張沒有表格的樣本，確認略過明細辨識時，實收欄位仍然可以單獨取得。'],
    en:['Make a passing receipt test fail',
      'A single charge of 500 and a total paid of 500 can hide a field mapping bug. Even an extractor that always picks the first number will pass. A sharper scan cannot distinguish the two fields.',
      'Keep the total fixed and split the charge into 300 and 200. Inspect the crop, the recognized text and the mapped field separately. If the total changes to 300, trace the source region. Keep a receipt without a table as well, to check that skipping line items still leaves the total available.'],
  },
  {
    id:'route-quality', date:'2026-12-12', topic:'Agentic RAG', project:'agentic-rag', article:'157-rag-rule-first-routing', term:'evaluation',
    zh:['路由變快了，我還會多記一欄',
      '在固定題庫裡，規則優先的流程平均少花了約一秒。讀到這個數字時，我最想知道哪些問題直接走了 FAQ。假設「如何申請帳號」能直接回答，把問題改成「外部人員也能申請帳號嗎」，同一條規則還應該接手嗎？',
      '我會在每題旁邊記下預期分支，再把實際走過的分支放在旁邊。尤其要找原本需要補問、最後卻直接回答的題目。舊版本的加權準確率和新版本的延遲來自不同階段，只有讓兩個版本跑過同一批題目，逐題核對，才知道省下的時間換來什麼。'],
    en:['One more column for a faster router',
      'Rule-first routing saved about a second on average in a fixed benchmark. Which questions took the FAQ shortcut? “How do I request an account?” might qualify. Change it to “Can an external contractor request an account?” and the same shortcut deserves scrutiny.',
      'Record the expected branch next to the actual one for every question. Look first for direct answers where clarification was needed. The earlier weighted accuracy and the later latency measurements came from different iterations. Score both versions on the same questions before drawing a quality conclusion.'],
  },
] as const;
