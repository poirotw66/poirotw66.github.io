import type { Lang } from '../i18n/ui';
import type { neighbors } from './topicGraph';

type Copy = Record<Lang, string>;
type Cases = {
  [K in keyof typeof neighbors]: {
    title: Copy;
    question: Copy;
    answer: Copy;
    connections: Record<(typeof neighbors)[K][number], Copy>;
  }
};

export const graphCases: Cases = {
  "rag": {
    "title": {
      "zh": "請假規定有兩版，怎麼知道答對了？",
      "en": "Which leave policy applies?"
    },
    "question": {
      "zh": "手冊舊版寫三天，新版改成五天。系統找到了兩份文件，回答三天，還附了連結。你會先查哪裡？",
      "en": "The old handbook allows three days. The new one allows five. Both turn up in search, but the answer cites three days. Where would you look first?"
    },
    "answer": {
      "zh": "先核對申請日期和條文生效日，再看送進模型的段落。若只有舊版，先查索引與篩選。若兩版都在，檢查引用的條文是否適用，再用生效日前後各一題重測。",
      "en": "Compare the application date with each policy’s effective date. If only the old text reached the model, inspect indexing and filters. If both did, check the cited clause. Retest with dates on either side of the change."
    },
    "connections": {
      "chunking": {
        "zh": "讓條文和生效日留在同一段",
        "en": "Keep the clause and date together"
      },
      "hybrid-retrieval": {
        "zh": "同時搜尋假別代碼與口語問法",
        "en": "Search by leave code and plain language"
      },
      "agentic-rag": {
        "zh": "證據衝突時，決定要不要再查",
        "en": "Decide when conflicting evidence merits another search"
      }
    }
  },
  "agent": {
    "title": {
      "zh": "工單缺了設備名稱，下一步要做什麼？",
      "en": "What should happen before a ticket is filed?"
    },
    "question": {
      "zh": "同事說「又連不上了」，手上有兩台電腦。助理應該直接開單嗎？",
      "en": "A colleague with two computers says “It won’t connect again.” Is that enough to file a ticket?"
    },
    "answer": {
      "zh": "先確認是哪台設備、哪個服務，再摘要待送內容。測試時讓使用者更正設備，檢查送出前的工單是否採用更正後的值。",
      "en": "Ask which device and service failed, then summarize the proposed ticket. Have the user correct the device and inspect whether the final ticket reflects that correction."
    },
    "connections": {
      "routing": {
        "zh": "判斷該補問還是交給服務台",
        "en": "Decide when to ask or escalate"
      },
      "tool-use": {
        "zh": "確認建單工具實際回傳的狀態",
        "en": "Check the ticketing tool’s actual response"
      },
      "memory": {
        "zh": "避免沿用上一張工單的設備",
        "en": "Avoid reusing the last ticket’s device"
      }
    }
  },
  "agentic-rag": {
    "title": {
      "zh": "第二次檢索能補回什麼？",
      "en": "Did another search add any evidence?"
    },
    "question": {
      "zh": "查「遠距津貼」只有舊公告。改查「居家辦公補助」後，又找到原來的公告。該繼續嗎？",
      "en": "Searching for “remote allowance” finds an old notice. Rephrasing it as “home office subsidy” returns the same notice. Keep trying?"
    },
    "answer": {
      "zh": "比對文件編號與版本。兩次都只拿到同一份舊公告，證據並未增加。若沒有其他可信來源，就交代缺口並停止，記下這題供維護者補文件。",
      "en": "Compare document IDs and versions. Two copies of the same outdated notice add no evidence. If no other reliable source is available, state the gap, stop and flag the missing document for review."
    },
    "connections": {
      "rag": {
        "zh": "先建立單次檢索的比較基準",
        "en": "Establish a single-search baseline"
      },
      "agent": {
        "zh": "設計重試、補問與停止條件",
        "en": "Set conditions for retries and stopping"
      },
      "evaluation": {
        "zh": "比較多查一次新增了多少有效證據",
        "en": "Measure the evidence gained per retry"
      }
    }
  },
  "attention": {
    "title": {
      "zh": "「它」指的是哪台設備？",
      "en": "Which screen is flickering?"
    },
    "question": {
      "zh": "「筆電接上螢幕後，它開始閃爍。」模型回答要換螢幕。從注意力權重能確認它理解正確嗎？",
      "en": "“I connected the laptop to the monitor and it started flickering.” The model suggests replacing the monitor. Can attention weights confirm its interpretation?"
    },
    "answer": {
      "zh": "把代名詞分別換成「筆電螢幕」與「外接螢幕」再比較答案。原句有歧義，能指出歧義並補問，比猜中一次更值得記錄。",
      "en": "Replace “it” with “the laptop screen” and “the external monitor” in separate tests. The original is ambiguous. Record whether the system asks for clarification before offering a fix."
    },
    "connections": {
      "token": {
        "zh": "看看句子拆成哪些處理單位",
        "en": "Inspect the units in the sentence"
      },
      "context-window": {
        "zh": "確認前文是否還在輸入範圍內",
        "en": "Check whether earlier text is still visible"
      },
      "embedding": {
        "zh": "比較詞的向量表示與上下文關係",
        "en": "Compare token representations in context"
      }
    }
  },
  "benchmark": {
    "title": {
      "zh": "兩次測驗差一分，能直接說進步了嗎？",
      "en": "Does a one-point gain mean progress?"
    },
    "question": {
      "zh": "同樣一百題，四題只答對一半。舊版部分正確給零分，新版給半分。怎麼公平比較？",
      "en": "Four of 100 answers are partially correct. One run awards zero for a partial answer and another gives half credit. How can you compare them?"
    },
    "answer": {
      "zh": "先用同一套規則重評兩版。光是調整這四題的給分就會差兩分。保留逐題輸出，才能找出真正改善或退步的題目。",
      "en": "Rescore both runs with one rubric. Changing the scoring for those four answers alone moves the total by two points. Keep individual outputs to identify genuine gains and regressions."
    },
    "connections": {
      "evaluation": {
        "zh": "先寫清楚部分正確怎麼給分",
        "en": "Define partial credit"
      },
      "harness": {
        "zh": "固定工具回應與執行環境",
        "en": "Hold tool responses and the environment constant"
      },
      "agentic-rag": {
        "zh": "測試多輪檢索的效益",
        "en": "Test the value of extra retrieval steps"
      }
    }
  },
  "bm25": {
    "title": {
      "zh": "錯誤碼只差一碼，為何找錯手冊？",
      "en": "Why did a code find the wrong manual?"
    },
    "question": {
      "zh": "搜尋 E-104 卻排出 E-140。明明標題有完整代碼，要先調排名參數嗎？",
      "en": "Searching for E-104 surfaces E-140 first. The exact code appears in a title. Should you tune ranking parameters first?"
    },
    "answer": {
      "zh": "先列出查詢和文件經過斷詞後留下的字串，確認連字號與數字是否保留。用兩個代碼交叉測試，再試著加入不含代碼的症狀描述。",
      "en": "Inspect tokens retained from both the query and the title. Check hyphens and digits. Test each code, then try describing the symptom without either code."
    },
    "connections": {
      "embedding": {
        "zh": "補上只描述症狀的問法",
        "en": "Handle symptom-only queries"
      },
      "hybrid-retrieval": {
        "zh": "合併代碼命中與語意候選",
        "en": "Combine code matches with semantic results"
      },
      "reranking": {
        "zh": "比較相似手冊的適用條件",
        "en": "Check which similar manual applies"
      }
    }
  },
  "chunking": {
    "title": {
      "zh": "表格切在哪裡才不會弄丟單位？",
      "en": "Where did the unit go?"
    },
    "question": {
      "zh": "第一頁寫「單位為千元」，第二頁只有「設備費 12」。系統回答 12 元，該改哪個步驟？",
      "en": "Page one says “Amounts in thousands.” Page two only says “Equipment 12.” The answer says 12 dollars. What should change?"
    },
    "answer": {
      "zh": "先看轉出的文字有沒有單位。若有，讓每個片段帶上表頭和單位，再單獨取出第二頁測試，確認可以還原 12,000 元。",
      "en": "Check the extracted text for the unit. If present, carry the header and unit into each chunk. Retrieve page two in isolation and verify that it yields 12,000 dollars."
    },
    "connections": {
      "ocr": {
        "zh": "確認原始欄名與數字有讀對",
        "en": "Check the original labels and digits"
      },
      "embedding": {
        "zh": "比較不同切法找到的段落",
        "en": "Compare passages from different splits"
      },
      "context-window": {
        "zh": "估算重複表頭占掉多少空間",
        "en": "Budget for repeated headers"
      }
    }
  },
  "context-engineering": {
    "title": {
      "zh": "更新了 FAQ，助理為何還在引用舊規定？",
      "en": "Why does an updated FAQ still yield old advice?"
    },
    "question": {
      "zh": "檢索得到新版規定，對話摘要卻留著舊版。要怎麼找出是哪一段在干擾？",
      "en": "Search finds the latest policy, but the conversation summary contains the old rule. How would you isolate the interference?"
    },
    "answer": {
      "zh": "固定問題與文件，分別在保留和移除舊摘要時作答。若答案跟著摘要改變，就替摘要加上版本檢查，並保留引用新版條文的測試。",
      "en": "Keep the question and documents fixed. Run with and without the stale summary. If the answer follows the summary, add a version check and keep a regression case for the new clause."
    },
    "connections": {
      "context-window": {
        "zh": "分配文件和對話各自的空間",
        "en": "Allocate space to history and sources"
      },
      "memory": {
        "zh": "讓過期摘要可以被汰換",
        "en": "Retire stale summaries"
      },
      "rag": {
        "zh": "追查最新條文從哪裡進來",
        "en": "Trace the updated policy to its source"
      }
    }
  },
  "context-window": {
    "title": {
      "zh": "文件塞得進去，為什麼回答還會斷掉？",
      "en": "Why is the answer cut short?"
    },
    "question": {
      "zh": "假設總額度是 8,000 個 token，指令與前文占 2,000，文件占 5,500。預計需要 1,000 個 token 作答，還差多少？",
      "en": "Instructions and history use 2,000 tokens, documents use 5,500 and the answer needs 1,000. How much space is missing from a shared 8,000-token budget?"
    },
    "answer": {
      "zh": "在輸入輸出共用額度的假設下，只剩 500，還差 500。先縮短重複段落，再確認關鍵限制仍在，別只截去文件尾端。",
      "en": "Only 500 remain, leaving a shortfall of 500. Remove repeated passages first. Check that essential constraints survive before trimming the end of the document."
    },
    "connections": {
      "token": {
        "zh": "把字數換成實際用量",
        "en": "Measure actual token usage"
      },
      "attention": {
        "zh": "檢查模型是否利用了關鍵段落",
        "en": "Check whether key passages affect the answer"
      },
      "context-engineering": {
        "zh": "選擇哪些資料值得保留",
        "en": "Choose what to keep"
      }
    }
  },
  "embedding": {
    "title": {
      "zh": "「進不去」和「登入失敗」是同一件事嗎？",
      "en": "Do similar symptoms mean the same fault?"
    },
    "question": {
      "zh": "員工問「進不去」，搜尋結果同時有 VPN 和薪資系統。兩篇都很接近，該直接選第一篇嗎？",
      "en": "“I can’t get in” retrieves both VPN and payroll guides with similar scores. Should you pick the first?"
    },
    "answer": {
      "zh": "先問系統名稱。用「VPN 進不去」和「薪資系統進不去」各查一次，看對應文件能否分別排在前面，再保留原句測試補問行為。",
      "en": "Ask which system is involved. Test “can’t get into VPN” and “can’t get into payroll” separately. Check that each guide leads for its own query and keep the original as a clarification test."
    },
    "connections": {
      "bm25": {
        "zh": "用產品代碼找精確詞",
        "en": "Match exact product codes"
      },
      "chunking": {
        "zh": "檢查段落是否保留系統名稱",
        "en": "Keep the system name in each passage"
      },
      "hybrid-retrieval": {
        "zh": "把語意相似與關鍵字一起用",
        "en": "Combine similarity and keyword matches"
      }
    }
  },
  "evaluation": {
    "title": {
      "zh": "引用了正確文件，為什麼還算答錯？",
      "en": "Can an answer cite the right source and still fail?"
    },
    "question": {
      "zh": "手冊寫「試用期須主管核准」，回答只說「可以申請」。檢索與回答各該怎麼評？",
      "en": "The policy requires supervisor approval during probation. The answer only says “You can apply.” How should you grade it?"
    },
    "answer": {
      "zh": "分別記錄正確段落有沒有進入候選、回答有沒有保留核准條件。這題可以通過檢索檢查，答案完整度仍需扣分。",
      "en": "Record whether retrieval found the clause and whether the answer retained the approval requirement. Retrieval can pass while answer completeness loses credit."
    },
    "connections": {
      "benchmark": {
        "zh": "把這題放入固定回歸題庫",
        "en": "Save the example for regression testing"
      },
      "reranking": {
        "zh": "找出正確段落在第幾名",
        "en": "Locate the correct passage in the ranking"
      },
      "routing": {
        "zh": "確認是否一開始就走錯任務",
        "en": "Check the initial task assignment"
      }
    }
  },
  "harness": {
    "title": {
      "zh": "換了模型，還是換了考試環境？",
      "en": "Did the model change or did the test change?"
    },
    "question": {
      "zh": "同一個任務昨天成功，今天工具逾時。要怎麼判斷模型是否退步？",
      "en": "A task worked yesterday. Today a tool timed out. How would you tell whether the model regressed?"
    },
    "answer": {
      "zh": "保留同一組工具輸入與回傳資料，先重播正常結果，再重播逾時。分別比較模型選了哪個動作，以及遇到失敗能否合理停止。",
      "en": "Freeze the tool input and replay a normal response, then a timeout. Compare the selected action and whether the system stops appropriately on failure."
    },
    "connections": {
      "agent": {
        "zh": "檢視每一步為何選這個動作",
        "en": "Examine each action choice"
      },
      "evaluation": {
        "zh": "把工具故障與判斷錯誤分開計分",
        "en": "Score tool failures separately from decisions"
      },
      "tool-use": {
        "zh": "定義逾時與空結果怎麼回傳",
        "en": "Distinguish timeouts from empty results"
      }
    }
  },
  "hybrid-retrieval": {
    "title": {
      "zh": "關鍵字和向量各推一篇，該相信誰？",
      "en": "Which search result wins?"
    },
    "question": {
      "zh": "查「E104 登入失敗」，兩份清單的第一名不同。一邊得 12，另一邊得 0.86，能直接選 12 嗎？",
      "en": "For “E104 login failure” two systems rank different articles first. One score is 12 and the other is 0.86. Should 12 win?"
    },
    "answer": {
      "zh": "先把兩邊的文件編號與名次並排。分數尺度不同，可以先按名次合併並去重，再用有標準答案的問題比較合併前後的前五名。",
      "en": "Line up document IDs and ranks. The scores use different scales. Try rank-based fusion and deduplication, then compare top-five results on labeled queries."
    },
    "connections": {
      "bm25": {
        "zh": "檢查錯誤碼有沒有命中",
        "en": "Verify the exact error code"
      },
      "embedding": {
        "zh": "找出用另一種說法描述的故障",
        "en": "Find alternate descriptions of the fault"
      },
      "reranking": {
        "zh": "重看合併後候選的適用性",
        "en": "Check relevance after merging"
      }
    }
  },
  "mcp": {
    "title": {
      "zh": "工具列得出來，就能直接替人改資料嗎？",
      "en": "Does listing a tool authorize a change?"
    },
    "question": {
      "zh": "同一台伺服器提供查詢與更新工單。使用者只問進度，助理應該送出哪個操作？",
      "en": "A server exposes both ticket lookup and updates. The user only asks for progress. Which operation should run?"
    },
    "answer": {
      "zh": "只需要讀取狀態。測試時記錄實際工具名稱與參數，確認沒有發出更新請求。另用明確要求修改的例子檢查授權與確認流程。",
      "en": "Read the status. Record tool names and arguments and verify that no update was sent. Test authorization and confirmation separately with an explicit edit request."
    },
    "connections": {
      "tool-use": {
        "zh": "核對工具參數與實際結果",
        "en": "Inspect tool arguments and results"
      },
      "agent": {
        "zh": "看助理如何選擇下一步",
        "en": "See how the next action is chosen"
      },
      "harness": {
        "zh": "用固定的工具回應重播測試",
        "en": "Replay fixed tool responses"
      }
    }
  },
  "memory": {
    "title": {
      "zh": "上次提到的設備，這次還適用嗎？",
      "en": "Does the previous device still apply?"
    },
    "question": {
      "zh": "早上詢問筆電，下午改問共用印表機。助理仍把筆電編號帶進工單，哪裡出了問題？",
      "en": "A morning question concerned a laptop. An afternoon ticket concerns a shared printer but still includes the laptop ID. What went wrong?"
    },
    "answer": {
      "zh": "檢查設備資訊綁定的是使用者還是單一案件。切換案件時先清空案件欄位，再回到舊案件，驗證兩邊能各自取回正確設備。",
      "en": "Check whether device state belongs to a person or a case. Clear case fields on a switch, then reopen the old case and verify each device independently."
    },
    "connections": {
      "context-engineering": {
        "zh": "決定哪些舊資訊可以帶回來",
        "en": "Choose which history to retrieve"
      },
      "agent": {
        "zh": "讓助理在有衝突時先確認",
        "en": "Clarify conflicting details"
      },
      "context-window": {
        "zh": "比較歷史記錄和本輪可見內容",
        "en": "Compare stored history with visible context"
      }
    }
  },
  "ocr": {
    "title": {
      "zh": "兩個 500，哪一個是實收？",
      "en": "Which 500 was actually paid?"
    },
    "question": {
      "zh": "明細和實收都寫 500，取第一筆也會答對。怎麼讓選錯欄位的程式露出破綻？",
      "en": "A line item and the paid amount both say 500. Picking the first number passes. How can you expose the mistake?"
    },
    "answer": {
      "zh": "把明細拆成 300 和 200，實收維持 500。再交換兩筆明細的位置。若答案跟著變化，先檢查欄位配對與來源框。",
      "en": "Split the charge into 300 and 200 while keeping the amount paid at 500. Swap the two rows. If the answer changes, inspect field pairing and the selected bounding box."
    },
    "connections": {
      "chunking": {
        "zh": "保留表頭與金額的對應",
        "en": "Preserve column labels beside amounts"
      },
      "rag": {
        "zh": "讓辨識後的文件可以被查詢",
        "en": "Search the extracted documents"
      },
      "evaluation": {
        "zh": "把讀對數字和選對欄位分開計分",
        "en": "Score digit reading and field selection separately"
      }
    }
  },
  "reranking": {
    "title": {
      "zh": "正確答案排第六，重排有用嗎？",
      "en": "Can reranking rescue sixth place?"
    },
    "question": {
      "zh": "第一輪找回十篇，正確條文排第六。重排器只收到前五篇，調整重排提示能救回來嗎？",
      "en": "The right clause ranks sixth among ten results. Only the first five reach the reranker. Can a better prompt rescue it?"
    },
    "answer": {
      "zh": "先將候選範圍擴到包含第六篇。用同一題比較重排前後的名次與耗時，若文件一直沒進候選，就回頭檢查檢索。",
      "en": "Expand the candidate list to include the sixth result. Compare rank and latency on the same query. If the clause never enters the list, inspect retrieval first."
    },
    "connections": {
      "hybrid-retrieval": {
        "zh": "擴大第一輪候選來源",
        "en": "Broaden the initial candidate pool"
      },
      "evaluation": {
        "zh": "衡量排名提升與延遲代價",
        "en": "Measure rank gains and latency"
      },
      "rag": {
        "zh": "追蹤哪些文件真的送去生成",
        "en": "Trace which sources reach generation"
      }
    }
  },
  "routing": {
    "title": {
      "zh": "相同網址，為何要走兩條流程？",
      "en": "Why send the same URL to two workflows?"
    },
    "question": {
      "zh": "第一個人請你「整理這篇新聞」，第二個人問「這件事是真的嗎」。把兩題都交給摘要工具會漏掉什麼？",
      "en": "One reader asks for a summary. Another asks if the story is true. What would a summarizer miss?"
    },
    "answer": {
      "zh": "查證需要列出待查的說法與可比對的來源。固定網址，只改最後一句要求，確認流程分別進入摘要與查證。",
      "en": "Verification needs a specific claim and an independent source to check it against. Keep the URL fixed, change the final instruction and verify that the two tasks go to different workflows."
    },
    "connections": {
      "agent": {
        "zh": "遇到要求不清時先補問",
        "en": "Clarify an ambiguous request"
      },
      "agentic-rag": {
        "zh": "查證時判斷是否需要再檢索",
        "en": "Decide when verification needs another search"
      },
      "harness": {
        "zh": "重播同一組請求檢查分派結果",
        "en": "Replay requests to check routing"
      }
    }
  },
  "token": {
    "title": {
      "zh": "同樣多的字，預算就會一樣嗎？",
      "en": "Does equal length mean equal cost?"
    },
    "question": {
      "zh": "兩份客服摘要字數相近，一份有大量產品編號。只看中文字數，能估出哪份比較貴嗎？",
      "en": "Two support summaries have similar character counts. One contains many product codes. Can character count tell you which costs more?"
    },
    "answer": {
      "zh": "用實際使用的分詞器或用量紀錄，分開計算輸入與輸出，再套用各自單價。保留相同問題，只改產品編號來觀察差異。",
      "en": "Use the target tokenizer or usage logs. Count input and output separately and apply their respective rates. Hold the question fixed and vary only the codes."
    },
    "connections": {
      "context-window": {
        "zh": "算出還能放多少段文件",
        "en": "Estimate remaining document space"
      },
      "attention": {
        "zh": "看模型如何處理不同位置的單位",
        "en": "Examine interactions across token positions"
      },
      "chunking": {
        "zh": "估算片段重疊增加的用量",
        "en": "Measure extra usage from overlapping chunks"
      }
    }
  },
  "tool-use": {
    "title": {
      "zh": "查詢成功，為什麼還是沒有工單？",
      "en": "Why did a successful lookup return nothing?"
    },
    "question": {
      "zh": "工具正常回傳空清單。助理可以直接說「這張工單不存在」嗎？",
      "en": "A tool returns an empty list without an error. Can the assistant conclude that the ticket does not exist?"
    },
    "answer": {
      "zh": "先核對查詢範圍和工單編號。用查無結果、沒有權限和連線逾時各跑一次，確認回答清楚區分三種狀態。",
      "en": "Check the search scope and ticket ID. Replay no matches, access denied and a timeout. Verify that the response distinguishes all three outcomes."
    },
    "connections": {
      "mcp": {
        "zh": "了解工具如何描述輸入與回傳",
        "en": "Inspect tool input and result definitions"
      },
      "routing": {
        "zh": "挑選適合問題的工具",
        "en": "Select a tool for the request"
      },
      "agent": {
        "zh": "讓下一步依結果調整",
        "en": "Adjust the next step to the result"
      }
    }
  }
};
