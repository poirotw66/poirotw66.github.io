type Passage = [string, string, string];

// The third field is a hand-assigned concept label, shared by both translations.
const corpus: Passage[][] = [
  [
    ['忘記密碼時，先開啟員工入口。', 'Open the staff portal for a forgotten password.', 'account'],
    ['在登入頁選擇重設密碼。', 'Choose Reset password on the sign-in page.', 'account reset'],
    ['驗證連結只寄到已登記的信箱。', 'The verification link goes to the registered email.', 'reset email'],
  ], [
    ['帳號鎖定後，重設密碼也無法解鎖。', 'A password reset cannot unlock a locked account.', 'account lock reset'],
    ['解鎖前要先向服務台驗證身分。', 'Verify your identity with support before unlocking.', 'lock'],
    ['恢復登入後請更新備援信箱。', 'Update the backup email after signing in.', 'account email'],
  ], [
    ['遠端工作前，先連上網路。', 'Check your internet connection before remote work.', 'network'],
    ['連不上 VPN 時，先確認是否能開啟公開網站。', 'If the VPN fails, try opening a public website.', 'vpn network'],
    ['若網站正常，請記錄 VPN 錯誤訊息。', 'If the site opens, record the VPN error message.', 'vpn'],
  ], [
    ['申請安裝軟體時，請附上裝置編號。', 'Include the device ID in software installation requests.', 'device software'],
    ['授權軟體要附核准紀錄。', 'Licensed applications need an approval record.', 'software approval'],
    ['完成後會以信箱通知申請人。', 'The applicant receives an email on completion.', 'email'],
  ],
];

export const questions: Passage[] = [
  ['怎麼重設密碼？', 'How to reset a password?', 'account reset'],
  ['信箱沒收到連結', 'Missing email link', 'email reset'],
  ['遠端連線失敗', 'Remote access failure', 'vpn network'],
  ['新電腦裝應用程式需要核准嗎？', 'Do apps on a new computer require approval?', 'device software approval'],
];

function terms(text: string) {
  return text.toLowerCase().match(/\p{Script=Han}|[a-z]+/gu) ?? [];
}

function dice(left: string[], right: string[]) {
  const a = new Set(left);
  const b = new Set(right);
  return a.size + b.size ? 2 * [...a].filter(x => b.has(x)).length / (a.size + b.size) : 0;
}

function pairs(words: string[]) {
  return words.slice(1).map((word, i) => words[i] + '-' + word);
}

export function retrieve({ en, question, chunk, weight, threshold, rerank, k }: {
  en: boolean; question: number; chunk: number; weight: number; threshold: number; rerank: boolean; k: number;
}) {
  if (![1, 2, 3].includes(chunk) || !questions[question]) throw new RangeError('Unknown retrieval preset');
  const language = en ? 1 : 0;
  const query = terms(questions[question][language]);
  const topics = terms(questions[question][2]);
  const candidates = corpus.flatMap((doc, i) => {
    const results = [];
    for (let j = 0; j < doc.length; j += chunk) {
      const part = doc.slice(j, j + chunk);
      const text = part.map(p => p[language]).join(en ? ' ' : '');
      const labels = [...new Set(part.flatMap(p => terms(p[2])))];
      const tokens = terms(text);
      const lexical = dice(query, tokens);
      const concept = dice(topics, labels);
      const base = weight * lexical + (1 - weight) * concept;
      const adjacent = dice(pairs(query), pairs(tokens));
      const score = rerank ? .7 * base + .3 * adjacent : base;
      results.push({ id: String.fromCharCode(65 + i) + (1 + j / chunk), text, labels, lexical, concept, base, adjacent, score });
    }
    return results;
  });
  const ranked = candidates.filter(hit => hit.base > 0 && hit.base >= threshold)
    .sort((a, b) => b.score - a.score || b.base - a.base);
  return { total: candidates.length, qualified: ranked.length, hits: ranked.slice(0, k) };
}

const intents = [
  ['password', /密碼|password|passphrase/i],
  ['network', /連不上|連線|網路|斷線|vpn|wi-?fi|connect|network|offline/i],
  ['software', /軟體|安裝|應用程式|install|software|\bapps?\b/i],
  ['access', /權限|存取|access|permission/i],
] as const;

export function route(message: string) {
  const matched = intents.filter(([, pattern]) => pattern.test(message))
    .map(([intent]) => intent);
  return matched.length ? matched : ['clarify'] as const;
}

export function accuracy(full: number, partial: number, wrong: number, credit: number) {
  const count = full + partial + wrong;
  return count > 0 ? { count, strict: full / count, weighted: (full + credit * partial) / count } : null;
}

// One row per query. The right half lists every relevant ID, including missed documents.
export function ranking(rows: string) {
  const lines = rows.trim().split(/\r?\n/).filter(line => line.trim());
  if (!lines.length) return null;
  const total = { precision: 0, recall: 0, f1: 0, mrr: 0, ndcg: 0 };
  for (const line of lines) {
    const lists = line.trim().split('|').map(list => list.trim().toUpperCase().split(/\s+/));
    if (lists.length !== 2 || lists.some(ids => !ids[0] || new Set(ids).size !== ids.length)) return null;
    const [ranked, expected] = lists;
    const relevant = new Set(expected);
    let hits = 0, dcg = 0, ideal = 0;
    ranked.forEach((id, index) => {
      const discount = 1 / Math.log2(index + 2);
      if (index < relevant.size) ideal += discount;
      if (relevant.has(id)) {
        if (hits === 0) total.mrr += 1 / (index + 1);
        hits++;
        dcg += discount;
      }
    });
    total.precision += hits / ranked.length;
    total.recall += hits / relevant.size;
    total.f1 += 2 * hits / (ranked.length + relevant.size);
    total.ndcg += dcg / ideal;
  }
  for (const key of Object.keys(total) as (keyof typeof total)[]) total[key] /= lines.length;
  return total;
}

export function cost(input: number, output: number, cached: number, requests: number, days: number,
  prices: { input: number; cached: number; output: number }) {
  const perRequest = (input * (1 - cached) * prices.input + input * cached * prices.cached + output * prices.output) / 1e6;
  const daily = perRequest * requests;
  const change = (prices.input - prices.cached) * cached * input / 1e6 * requests * days;
  return { perRequest, daily, monthly: daily * days, saved: change };
}

type Vector = readonly [number, number];

export function cosine([x, y]: Vector, [a, b]: Vector) {
  const denominator = Math.hypot(x, y) * Math.hypot(a, b);
  return denominator ? Math.min(1, Math.max(-1, (x * a + y * b) / denominator)) : null;
}

// Both languages use the same illustrative coordinates and version markers.
export const titles = [
  { id: 'A', zh: 'VPN 登入', en: 'VPN login', xy: [9, 2], current: false },
  { id: 'B', zh: '遠端連線與身分驗證', en: 'Remote access and authentication', xy: [5, 9], current: true },
  { id: 'C', zh: '重設密碼', en: 'Reset password', xy: [10, 0], current: true },
  { id: 'D', zh: '檢查網路狀態', en: 'Check network status', xy: [1, 8], current: true },
] as const;

export const searches = [
  { zh: 'VPN 登入', en: 'VPN login', xy: [5, 9] },
  { zh: '忘記密碼', en: 'Forgot password', xy: [10, 1] },
  { zh: '網路斷線', en: 'Network offline', xy: [1, 10] },
] as const;

export function hybrid(en: boolean, preset: number, wordWeight: number, vector?: Vector) {
  const lang = en ? 'en' : 'zh';
  const query = searches[preset];
  const xy = vector ?? query.xy;
  if (xy[0] === 0 && xy[1] === 0) return [];
  return titles.map(doc => {
    const lexical = dice(terms(query[lang]), terms(doc[lang]));
    const similarity = cosine(xy, doc.xy)!;
    return { ...doc, lexical, similarity, score: wordWeight * lexical + (1 - wordWeight) * similarity };
  }).sort((a, b) => b.score - a.score);
}

export function rerank(en: boolean, preset: number, count: number, current: boolean, weight: number) {
  return hybrid(en, preset, .7).slice(0, count).map((doc, i) => ({
    ...doc, rank: i + 1, adjusted: (1 - weight) * doc.score + weight * Number(current === doc.current),
  })).sort((a, b) => b.adjusted - a.adjusted);
}

export function allocateContext(capacity: number, reserve: number, history: number, evidence: number, historyFirst: boolean) {
  const fixed = 128;
  const available = capacity - reserve - fixed;
  if (available < 0) return null;
  const keptHistory = Math.min(history, historyFirst ? available : Math.max(0, available - evidence));
  const keptEvidence = Math.min(evidence, available - keptHistory);
  const used = keptHistory + keptEvidence;
  return { fixed, keptHistory, keptEvidence, dropped: history + evidence - used, free: available - used };
}

export function workflow(scenario: string, reply: string) {
  if (scenario === 'unclear') return ['receive', 'clarify'] as const;
  if (scenario === 'match') return ['receive', 'search', 'cite'] as const;
  const outcome = reply === 'yes' ? 'ticket' : reply === 'no' ? 'stop' : 'wait';
  return ['receive', 'search', 'ask', outcome] as const;
}

export function claimExamples(en: boolean) {
  const t = (zh: string, eng: string) => en ? eng : zh;
  const evidence = [
    { id: 'A', field: 'channel', value: 'form', text: t('新版申請一律使用服務表單。', 'All new requests go through the service form.') },
    { id: 'B', field: 'attachment', value: 'device', text: t('請在申請時提供裝置編號。', 'Include the device ID with the request.') },
  ];
  const form = { field: 'channel', value: 'form', text: t('請用表單申請。', 'Use the form.') };
  const email = { field: 'channel', value: 'email', text: t('請寄信申請。', 'Send a request by email.') };
  const device = { field: 'attachment', value: 'device', text: t('請提供裝置編號。', 'Provide the device ID.') };
  const time = { field: 'deadline', value: 'oneDay', text: t('一天內就會完成。', 'It will be ready in a day.') };
  return { evidence, answers: [
    { label: t('舊管道與時限承諾', 'Old channel and a promise'), claims: [email, device, time] },
    { label: t('依新版文件回答', 'Updated instructions'), claims: [form, device] },
    { label: t('新版流程加上時限', 'Updated steps with a deadline'), claims: [form, device, time] },
  ] };
}

export function verifyClaims(en: boolean, answer: number, citations: string[]) {
  const { evidence, answers } = claimExamples(en);
  return answers[answer].claims.map(claim => {
    const source = evidence.find(entry => entry.field === claim.field && citations.includes(entry.id));
    const status = !source ? 'missing' : source.value === claim.value ? 'supported' : 'contradicted';
    return { text: claim.text, source: source?.id, status } as const;
  });
}
