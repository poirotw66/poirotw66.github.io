import { pair, page, type DeckMetadata } from '../metadata';

export default {
  order: 1,
  zh: '兩個 500，哪個才是實收？',
  en: 'Two 500s. Which one was paid?',
  slug: '159-ocr-field-normalization',
  project: 'ocr-automation',
  lab: 'context',
  topics: ['OCR', 'JSON'],
  summary: pair('拆開模擬收據上的明細，追蹤 OCR 從定位、辨識到 JSON 欄位的每一步。', 'Split a receipt into two charges. Trace each amount from the OCR crop to its JSON field.'),
  prompt: pair('把唯一一筆明細拆成 300 和 200，總額維持 500。若實收變成 300，先檢查什麼？', 'Split a single charge into 300 and 200, keeping 500 as the total. What would you inspect if the API returned 300?'),
  answer: pair('先比對裁切區域，再讀辨識文字。若數字都正確，檢查欄位映射有沒有把第一行明細當成實收。', 'Compare the crops, then read the recognized text. If the digits are correct, check whether the first line item was mapped to the paid amount.'),
  pages: [
    page(pair('哪個才是實收？', 'Which amount was paid?'),
      pair('檢查費和實收同為 500。只比對金額會漏掉選錯欄位的問題。', 'Both the exam fee and the total paid are 500. A check on the amount alone misses the field selection error.')),
    page(pair('把一筆費用拆成兩筆', 'Split one charge into two'),
      pair('拆成 300 和 200 後，取第一筆的程式回傳 300，實收仍是 500。', 'Split the fee into 300 and 200. Reading the first charge now gives 300 even though the total paid remains 500.')),
    page(pair('從紙上的一行到 JSON', 'From one line to JSON'),
      pair('先定位底部實收區，再核對辨識到的標籤和數字，最後確認 receivedAmount 是 500。', 'Locate the paid row, read the label and number together, then check that receivedAmount is 500.')),
    page(pair('換張收據，規則還管用嗎？', 'Will the rule survive a new layout?'),
      pair('分別用一筆明細、無表格和兩筆明細測試。比較取第一筆和依實收標籤兩個規則的來源。', 'Test one charge, no table and two charges. Compare the source picked by the first-amount rule with the paid-label rule.')),
  ],
} satisfies DeckMetadata;
