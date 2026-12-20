import type { Lang } from '../../i18n/ui';
import { projectResults } from '../../data/projectEvidence';
import { toLocalizedPath } from '../../i18n/utils';

export function profile(lang:Lang) {
  const isEn = lang === 'en';
  const linkedInHref = 'https://www.linkedin.com/in/wei-cyun-chang-23a882219/';
  const githubHref = 'https://github.com/poirotw66';
  const email = 'poirotw66@gmail.com';
  const emailHref = isEn
    ? `mailto:${email}?subject=Speaking%20or%20technical%20exchange%20invitation`
    : `mailto:${email}?subject=${encodeURIComponent('演講或技術交流邀請')}`;

  const copy = isEn
    ? {
        title: 'Speaking, engineering & contact',
        kicker: 'SPEAKING · ENGINEERING EXCHANGE',
        lead: 'I translate frontier AI into architecture decisions, working systems, and engineering lessons teams can act on.',
        meta: 'AI Platform & Agentic AI Engineer / Agent systems / RAG / Evaluation',
        primary: 'Send an invitation',
        secondary: 'Connect on LinkedIn',
        experienceTitle: 'Engineering background',
        experienceLead: 'My practical experience connects document intelligence, hybrid retrieval, agent orchestration, and platform governance. Each area links to verified projects or deep-dive notes.',
        talksTitle: 'Selected talks',
        talksLead: 'Public conference sessions with links to event programs, related articles, and available slides.',
        topicsTitle: 'Topics I can speak about',
        topicsLead: 'Structured sessions tailored for engineering leadership, AI architects, and development teams.',
        kitTitle: 'Speaker kit & media',
        kitLead: 'Copyable bios, downloadable photo, and slides references for conference organizers and technical meetups.',
        shortBioTitle: 'Short bio (for event programs & announcements)',
        longBioTitle: 'Full bio (for introductions & speaker profiles)',
        copyShort: 'Copy short bio',
        copyLong: 'Copy full bio',
        copied: 'Copied to clipboard!',
        downloadTxt: 'Download speaker kit (.txt)',
        downloadPhoto: 'Download speaker photo (WebP)',
        photoAttribution: 'Credit: Justin (Bloss0m)',
        methodTitle: 'Editorial method',
        methodLead: 'Bloss0m is an engineering publication: AI can assist the workflow, but evidence, interpretation, and publication decisions remain accountable to the author.',
        contactTitle: 'Useful details for an invitation',
        contactText: 'When possible, include the audience, topic, format, location or online setup, and expected date. I welcome conferences, internal engineering sessions, podcasts, and architecture exchanges.',
        ctaTitle: 'Bring frontier AI and engineering reality into the same conversation.',
        ctaText: 'For speaking invitations or technical exchange, send the context directly by email or LinkedIn.',
        ctaButton: 'Send an invitation',
        targetAudienceLabel: 'Audience:',
        takeawayLabel: 'Key takeaway:',
        slidesLabel: 'Download slides (PDF) →',
      }
    : {
        title: '演講、工程實作與聯絡',
        kicker: 'SPEAKING · ENGINEERING EXCHANGE',
        lead: '把 AI 前沿研究轉成架構判斷、可運行系統，以及團隊真正能帶走的工程經驗。',
        meta: 'AI Platform 與 Agentic AI 工程師 / Agent 系統 / RAG / 評測',
        primary: '寄出演講邀請',
        secondary: '透過 LinkedIn 聯絡',
        experienceTitle: '工程經歷',
        experienceLead: '我的實務路徑串起文件智能、混合檢索、Agent 協作狀態機與平台治理；每項經歷皆可連結至公開案例或架構專文查驗。',
        talksTitle: '代表演講',
        talksLead: '公開研討會分享，附活動議程、相關文章與可下載的投影片。',
        topicsTitle: '可以分享的主題',
        topicsLead: '針對技術主管、AI 架構師與工程團隊設計的結構化主題。',
        kitTitle: '講者資料與活動素材',
        kitLead: '提供活動主辦方直接選取或下載的長短簡介、活動照片與投影片連結。',
        shortBioTitle: '短簡介（適合活動手冊、議程簡介與社群發文）',
        longBioTitle: '完整簡介（適合主持人開場與講者介紹頁）',
        copyShort: '複製短簡介',
        copyLong: '複製完整簡介',
        copied: '已複製到剪貼簿！',
        downloadTxt: '下載文字講者包 (.txt)',
        downloadPhoto: '下載講者照片 (WebP)',
        photoAttribution: '照片署名：Justin (Bloss0m)',
        methodTitle: '編輯與研究方法',
        methodLead: 'Bloss0m 是工程實作型出版：AI 可以協助整理流程，但證據、判讀與最終發布決策由作者負責。',
        contactTitle: '邀請時可以提供',
        contactText: '若方便，請附上聽眾、主題、形式、地點或線上方式與預計日期。歡迎研討會、企業內部技術分享、Podcast 與架構交流。',
        ctaTitle: '把前沿 AI 講清楚，也把工程現場帶進討論',
        ctaText: '演講邀請或技術交流，可以直接透過 Email 或 LinkedIn 說明需求。',
        ctaButton: '寄出演講邀請',
        targetAudienceLabel: '適合對象：',
        takeawayLabel: '聽眾收穫：',
        slidesLabel: '下載演講投影片 (PDF) →',
      };

  const experience = isEn
    ? [
        {
          title: 'Enterprise Knowledge QA & Agentic RAG Pipeline',
          description: `Designed LangGraph state machines, rule-first routing, hybrid retrieval (BM25 + ChromaDB + RRF), and answer evaluation loops. I measured ${projectResults.accuracy.value} weighted accuracy on a fixed 100-query benchmark.`,
          href: toLocalizedPath('/projects/agentic-rag/', lang),
          linkLabel: 'View Agentic RAG case study →',
        },
        {
          title: 'Medical Receipt End-to-End OCR & Normalization Pipeline',
          description: `Built medical receipt OCR pipelines combining UVDoc rectification, YOLOv7 two-stage layout/table detection, PaddleOCR, and HospitalPipeline adapters to normalize ${projectResults.formats.value} hospital formats into unified JSON contracts.`,
          href: toLocalizedPath('/projects/ocr-automation/', lang),
          linkLabel: 'View OCR API project →',
        },
        {
          title: 'Financial GenAI Platform Engineering & Governance',
          description: 'Researched cloud-native AI runtimes, MCP tool governance, multi-agent orchestration, and operational handoff contracts, structuring the transition from PoC to an operable Agentic Operating System.',
          href: toLocalizedPath('/blog/38-financial-genai-platform-engineering/', lang),
          linkLabel: 'Read Financial GenAI platform engineering →',
        },
      ]
    : [
        {
          title: '企業知識問答與 Agentic RAG 管線',
          description: `設計 LangGraph 狀態機、Rule-first 路由、BM25 + ChromaDB 混合檢索與答案自我評估迴圈。我用固定 100 題測得 ${projectResults.accuracy.value} 加權準確率。`,
          href: toLocalizedPath('/projects/agentic-rag/', lang),
          linkLabel: '查看 Agentic RAG 案例 →',
        },
        {
          title: '醫療收據端對端 OCR 與結構化管線',
          description: `主導醫療收據 OCR 系統，結合 UVDoc 影像校正、YOLOv7 兩階段版面與表格偵測、PaddleOCR 與 HospitalPipeline，將 ${projectResults.formats.value} 家醫院的收據轉成一致的 JSON 格式。`,
          href: toLocalizedPath('/projects/ocr-automation/', lang),
          linkLabel: '查看收據 OCR API 專案 →',
        },
        {
          title: '金融級生成式 AI 平台架構與治理',
          description: '專注金融雲原生 AI Runtime、MCP 工具標準化治理、多代理協作架構與上線交接契約，梳理企業從 PoC 到可營運 Agentic Operating System 的工程路徑。',
          href: toLocalizedPath('/blog/38-financial-genai-platform-engineering/', lang),
          linkLabel: '閱讀金融 AI 平台工程架構解析 →',
        },
      ];

  const topics = isEn
    ? [
        {
          title: 'From Agent Demo to Agent System',
          description: 'Orchestration, tools, memory, evaluation, observability, permissions, and safety boundaries.',
          audience: 'Engineering leadership, AI architects, senior backend engineers',
          takeaway: 'Architectural patterns and evaluation frameworks to transform fragile agent demos into operable, traceable systems.',
        },
        {
          title: 'RAG Beyond Retrieval: Enterprise Knowledge Architecture',
          description: 'Knowledge architecture, hybrid search (Vector + BM25 + RRF), context validation, and self-retry.',
          audience: 'Teams deploying internal enterprise knowledge bases and unstructured doc Q&A',
          takeaway: 'Production pipelines addressing synonyms, domain terms, tables, and hallucination containment.',
        },
        {
          title: 'Financial-Grade AI Platform Engineering & Governance',
          description: 'Cloud Native AI Runtime, MCP tool governance, LLM-as-a-Judge, and production handoff contracts.',
          audience: 'Decision-makers and platform engineers facing compliance, audit, and mission-critical requirements',
          takeaway: 'Learn the three requirements for launching financial AI, how to keep an audit trail, and what to include in a control plane contract.',
        },
        {
          title: 'LLM Wiki & Knowledge Change Validation',
          description: 'Knowledge compilation, source tracking, change impact analysis, answer regression, and human approval.',
          audience: 'Engineers, architects, and technical leaders building enterprise RAG or maintaining knowledge systems',
          takeaway: 'Manage knowledge updates through Knowledge Change PRs, verifying new eligibility conditions, preserved rules, and answer quality.',
        },
      ]
    : [
        {
          title: '從 Agent Demo 到 Agent System',
          description: '協作架構、工具、記憶、評測、可觀測性、權限與安全邊界。',
          audience: '技術主管、AI 架構師、資深後端工程師',
          takeaway: '學會如何設計架構與評測流程，讓團隊在 Agent 上線後能維護系統、追查問題。',
        },
        {
          title: '超越基礎檢索的 Enterprise RAG',
          description: '知識架構、混合檢索（Vector + BM25 + RRF）、上下文驗證與自我重試迴圈。',
          audience: '正在建置企業知識庫、需要從不同格式的文件中找出答案的技術團隊',
          takeaway: '了解如何設計檢索流程，處理同義詞、專業術語和表格資料，並減少模型編造答案的情況。',
        },
        {
          title: '金融級 AI 平台工程與治理契約',
          description: '雲端原生 AI Runtime、MCP 工具標準化治理、LLM as a Judge 與上線交接契約。',
          audience: '面臨合規監管、高風險業務場景的決策者與平台架構師',
          takeaway: '了解金融 AI 上線前必須滿足的三項條件、如何保留稽核紀錄，以及如何訂定控制面契約。',
        },
        {
          title: 'LLM Wiki 與知識變更驗證',
          description: '知識編譯、來源追溯、變更影響分析、答案回歸與人工核可。',
          audience: '建置企業 RAG、維護知識庫的工程師、架構師與技術主管',
          takeaway: '用 Knowledge Change PR 管理知識更新，同時驗證新規生效條件、既有規則保留與回答品質。',
        },
      ];

  const editorialMethod = isEn
    ? [
        ['Primary evidence first', 'Technical claims are traced to papers, official documentation, specifications, repositories, or first-party announcements whenever possible.'],
        ['Synthesis over summary', 'Each article must add architecture, trade-offs, limitations, experiments, or an actionable engineering decision beyond its sources.'],
        ['Transparent AI assistance', 'AI may support research organization, drafting, localization, and visual ideation. The author verifies material claims, links, bilingual parity, and final editorial judgment.'],
        ['Living technical notes', 'Substantive corrections and re-verification update the modified date. Durable guides are maintained as topic hubs rather than republished as artificial freshness.'],
      ]
    : [
        ['優先使用一手證據', '技術主張盡可能回到論文、官方文件、規格、程式碼倉庫或第一方公告。'],
        ['重視綜合判讀，而非來源摘要', '每篇文章必須在來源之外補上架構、取捨、限制、實驗或可採取的工程決策。'],
        ['透明揭露 AI 協作', 'AI 可協助研究整理、草稿、雙語在地化與視覺發想；重要主張、連結、雙語一致性與最終判斷由作者確認。'],
        ['把技術文章視為持續維護的筆記', '實質修正與重新驗證會更新修改日期；長青指南以主題入口持續維護，不用換日期製造新鮮感。'],
      ];

  return { linkedInHref, githubHref, email, emailHref, copy, experience, topics, editorialMethod };
}

export type ContactCopy = ReturnType<typeof profile>["copy"];
