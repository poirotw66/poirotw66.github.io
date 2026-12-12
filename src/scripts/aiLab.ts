import { recordExperiment } from '../features/library/activity';
import {
  accuracy, allocateContext, cost, hybrid, questions, ranking, rerank, retrieve, route,
  searches, verifyClaims, workflow,
} from '../utils/aiLab';

const root = document.querySelector<HTMLElement>('.ai-lab');
const en = root?.dataset.locale === 'en';
const t = (zh: string, eng: string) => en ? eng : zh;
const locale = en ? 'en-US' : 'zh-TW';
const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 2 });
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 8 });
const fmt = (value: number) => value > 0 && value < 1e-8 ? '< $0.00000001' : money.format(value);

function node<K extends keyof HTMLElementTagNameMap>(tag: K, text: string) {
  const item = document.createElement(tag);
  item.textContent = text;
  return item;
}

function row(label: string, value: string) {
  const item = node('div', '');
  item.className = 'metric';
  item.append(node('span', label), node('strong', value));
  return item;
}

function bar(score: number) {
  const meter = node('meter', '');
  meter.value = score;
  meter.setAttribute('aria-hidden', 'true');
  return meter;
}

function trace(form: HTMLFormElement, scenario: string, reply: string) {
  const steps = workflow(scenario, reply);
  const current = Math.max(0, Math.min(steps.length - 1, Number(form.dataset.step ?? 0)));
  form.dataset.step = String(current);
  const consent = form.querySelector<HTMLSelectElement>('[name=reply]')!;
  consent.disabled = scenario !== 'miss';
  for (const button of form.querySelectorAll<HTMLButtonElement>('[data-move]')) {
    const target = current + Number(button.dataset.move);
    button.setAttribute('aria-disabled', String(target < 0 || target >= steps.length));
  }
  const labels = {
    receive: [t('接收請求', 'Read request'), form.querySelector<HTMLSelectElement>('[name=scenario]')!.selectedOptions[0].text],
    clarify: [t('補問後暫停', 'Pause to clarify'), t('請問是哪個步驟出錯？', 'Which step failed?')],
    search: [t('搜尋說明', 'Look for instructions'), scenario === 'match' ? t('找到新版申請指南。', 'Found the current guide.') : t('沒有送出失敗的排解指南。', 'No guide covers submission errors.')],
    cite: [t('引用文件回答', 'Cite and answer'), t('依新版指南，請填寫服務表單。', 'The current guide calls for a service form.')],
    ask: [t('請求確認', 'Ask for consent'), t('要我為表單送出失敗的問題建立工單嗎？', 'May I open a ticket for the failed submission?')],
    wait: [t('等待回覆', 'Await reply'), t('尚未建單。試著改變回覆。', 'No ticket yet. Try changing the reply.')],
    stop: [t('結束', 'Stop'), t('已拒絕建單，不再繼續。', 'Consent declined. No ticket created.')],
    ticket: [t('模擬工單', 'Mock ticket'), t('已確認同意，建立範例 DEMO-01。', 'Confirmed. Created example DEMO-01.')],
  };
  const list = node('ol', '');
  list.className = 'trajectory';
  steps.slice(0, current + 1).forEach((step, i) => {
    const item = node('li', '');
    item.append(node('strong', (i + 1) + ' · ' + labels[step][0]), node('p', labels[step][1]));
    if (i === current) item.setAttribute('aria-current', 'step');
    list.append(item);
  });
  return [row(t('執行進度', 'Progress'), (current + 1) + ' / ' + steps.length), bar((current + 1) / steps.length), list];
}

function display(form: HTMLFormElement, output: HTMLElement) {
  const values = new FormData(form);
  const value = (key: string) => String(values.get(key) ?? '');
  const n = (key: string) => Number(value(key));
  const fragment = document.createDocumentFragment();
  const tool = form.dataset.tool;
  const invalid = t('請確認每個欄位的數字與範圍。', 'Check each number and its allowed range.');
  form.querySelectorAll<HTMLElement>('[data-value]').forEach(item => {
    item.textContent = value(item.dataset.value!);
  });
  if (tool === 'retrieval') {
    const rerank = values.has('rerank');
    const { hits, total, qualified } = retrieve({
      en, question: n('question'), chunk: n('chunk'), k: n('k'),
      threshold: n('threshold') / 100, weight: n('weight') / 100, rerank,
    });
    fragment.append(
      row(t('通過初篩', 'Qualified'), qualified + ' / ' + total),
      node('p', t('查詢標籤', 'Query topics') + ' · ' + questions[n('question')][2])
    );
    if (!hits.length) fragment.append(node('p', t('沒有符合的段落。試試降低門檻。', 'No matching chunks. Try lowering the threshold.')));
    for (const hit of hits) {
      const item = node('div', '');
      item.className = 'hit';
      item.append(row(hit.id, percent.format(hit.score)), bar(hit.score), node('p', hit.text),
        node('small', t('字詞 ', 'Words ') + percent.format(hit.lexical)
          + t(' · 主題 ', ' · Topics ') + percent.format(hit.concept)
          + (rerank ? t(' · 詞對 ', ' · Pairs ') + percent.format(hit.adjacent) : '')),
        node('small', hit.labels.join(' · ')));
      fragment.append(item);
    }
  } else if (tool === 'routing') {
    const tasks = route(value('message'));
    const paths = {
      password: [t('密碼', 'Password'), t('查詢重設密碼 FAQ，先確認使用哪個系統。', 'Look up the password FAQ and confirm the affected system.')],
      network: [t('網路', 'Network'), t('追問連不上的服務與錯誤訊息，再查詢文件。', 'Ask which service failed and collect the error before retrieval.')],
      software: [t('軟體', 'Software'), t('詢問軟體名稱與裝置類型，查詢安裝條件。', 'Ask for the application and device type, then check install requirements.')],
      access: [t('權限', 'Access'), t('確認申請範圍，交由權限負責人審核。', 'Clarify scope and refer to the access owner for review.')],
      clarify: [t('補問', 'Clarify'), t('你在哪一步遇到問題？請描述操作與預期結果。', 'Which step failed? Describe the action and expected outcome.')],
    };
    fragment.append(row(t('匹配的任務類別', 'Matched topics'), String(tasks[0] === 'clarify' ? 0 : tasks.length)));
    tasks.forEach((intent, i) => {
      const [name, next] = paths[intent];
      const step = node('div', '');
      step.className = 'branch';
      step.append(node('strong', '0' + (i + 1) + ' / ' + name), node('p', next));
      fragment.append(step);
    });
    fragment.append(node('small', t('若仍未解決，先彙整未完成事項，再詢問是否建單。', 'If unresolved, summarize outstanding issues and ask before opening a ticket.')));
  } else if (tool === 'evaluation') {
    const result = accuracy(n('full'), n('partial'), n('wrong'), n('credit') / 100);
    if (!form.checkValidity()) fragment.append(node('p', invalid));
    else if (!result) fragment.append(node('p', t('至少要有一題。', 'Enter at least one answer.')));
    else fragment.append(
      row(t('總題數', 'Answers'), result.count.toLocaleString(locale)),
      row(t('嚴格準確率', 'Strict accuracy'), percent.format(result.strict)), bar(result.strict),
      row(t('加權準確率', 'Weighted accuracy'), percent.format(result.weighted)), bar(result.weighted)
    );
    const metrics = ranking(value('ranking'));
    fragment.append(node('h4', t('檢索排名', 'Retrieval ranking')));
    if (!metrics) fragment.append(node('p', t('每列要有兩組不重複的編號，並以 | 分隔。', 'Provide two lists separated by | on each row. Use unique IDs within each list.')));
    else fragment.append(
      row('Precision', percent.format(metrics.precision)), row('Recall', percent.format(metrics.recall)),
      row('F1', metrics.f1.toFixed(3)), row('MRR', metrics.mrr.toFixed(3)), row('nDCG', metrics.ndcg.toFixed(3))
    );
  } else if (tool === 'cost') {
    if (!form.checkValidity()) fragment.append(node('p', invalid));
    else {
      const results = ['A', 'B'].map(model => cost(n('input'), n('output'), n('cached') / 100, n('requests'), n('days'),
        { input: n(model + 0), cached: n(model + 1), output: n(model + 2) }));
      const difference = results[0].monthly - results[1].monthly;
      fragment.append(row(t('每月差額（A − B）', 'Monthly difference (A − B)'), fmt(difference)));
      results.forEach((model, i) => {
        fragment.append(node('h4', t('模型 ', 'Model ') + (i ? 'B' : 'A') + ' · USD'),
          row(t('每次請求', 'Per request'), fmt(model.perRequest)),
          row(t('每天', 'Daily'), fmt(model.daily)),
          row(t('每月', 'Monthly'), fmt(model.monthly)), bar(model.monthly / (Math.max(results[0].monthly, results[1].monthly) || 1)),
          row(t('每月快取節省', 'Monthly cache savings'), fmt(model.saved)));
      });
    }
  } else if (tool === 'vector' || tool === 'hybrid' || tool === 'reranker') {
    const preset = n('preset');
    const xy = tool === 'vector' ? [n('x'), n('y')] as const : searches[preset].xy;
    type Hit = ReturnType<typeof hybrid>[number] & { adjusted?: number; rank?: number };
    const docs: Hit[] = tool === 'reranker'
      ? rerank(en, preset, n('pool'), value('version') === 'current', n('edition') / 100)
      : hybrid(en, preset, n('words') / 100, xy);
    fragment.append(row(t('查詢向量', 'Query vector'), '[' + xy.join(', ') + ']'));
    if (!docs.length) fragment.append(node('p', t('零向量沒有方向。請提高任一數值。', 'The zero vector has no direction. Increase either value.')));
    if (tool === 'hybrid') fragment.append(row(t('字詞 / 向量', 'Lexical / vector'), n('words') + '% / ' + (100 - n('words')) + '%'));
    if (tool === 'reranker') fragment.append(node('p', t('原排名 → 新排名', 'Initial → new rank')));
    docs.forEach((doc, i) => {
      const details = node('div', '');
      details.className = 'hit';
      const edition = doc.current ? t('現行版', 'Current') : t('封存版', 'Archived');
      const place = doc.rank ? doc.rank + ' → ' + (i + 1) : i + 1;
      const score = doc.adjusted ?? doc.score;
      details.append(row(place + ' · ' + doc.id + ' · ' + (en ? doc.en : doc.zh), score.toFixed(3)), bar(score),
        node('small', edition + ' · [' + doc.xy.join(', ') + ']'));
      if (doc.rank) details.append(node('small', t('初分 ', 'Initial score ') + doc.score.toFixed(3)));
      if (tool === 'hybrid') details.append(node('small', t('字詞 ', 'Lexical ') + doc.lexical.toFixed(3)
        + t(' · 向量 ', ' · Vector ') + doc.similarity.toFixed(3)));
      fragment.append(details);
    });
  } else if (tool === 'context') {
    const capacity = n('capacity');
    const allocation = allocateContext(capacity, n('reserve'), n('history'), n('evidence'), value('priority') === 'history');
    if (!allocation) fragment.append(node('p', t('視窗裝不下指令和預留輸出。請減少預留或放大視窗。', 'The instructions and output reserve exceed capacity. Reduce the reserve or enlarge the window.')));
    else {
      fragment.append(row(t('已配置 Token', 'Allocated tokens'), (capacity - allocation.free) + ' / ' + capacity),
        bar(1 - allocation.free / capacity),
        node('small', t('包含指令和問題 128，預留輸出 ', 'Includes 128 for instructions and question, plus output reserve ') + n('reserve')),
        row(t('保留對話', 'History retained'), allocation.keptHistory + ' / ' + n('history')),
        bar(allocation.keptHistory / (n('history') || 1)),
        row(t('保留引用', 'Evidence retained'), allocation.keptEvidence + ' / ' + n('evidence')),
        bar(allocation.keptEvidence / (n('evidence') || 1)),
        row(t('截斷 Token', 'Truncated tokens'), String(allocation.dropped)),
        row(t('可用餘額', 'Unused tokens'), String(allocation.free)));
    }
  } else if (tool === 'workflow') {
    fragment.append(...trace(form, value('scenario'), value('reply')));
  } else if (tool === 'hallucination') {
    const claims = verifyClaims(en, n('answer'), values.getAll('citations').map(String));
    const supported = claims.filter(claim => claim.status === 'supported').length;
    const labels = { supported: t('支持', 'Supported'), contradicted: t('矛盾', 'Contradicted'), missing: t('證據不足', 'Insufficient evidence') };
    fragment.append(row(t('支持率', 'Support rate'), percent.format(supported / claims.length)), bar(supported / claims.length));
    claims.forEach(claim => {
      const branch = node('div', '');
      branch.className = 'branch';
      branch.append(node('strong', labels[claim.status] + (claim.source ? ' · ' + claim.source : '')), node('p', claim.text));
      fragment.append(branch);
    });
  }
  output.replaceChildren(fragment);
}

root?.querySelectorAll<HTMLFormElement>('form[data-tool]').forEach(form => {
  const output = form.parentElement!.querySelector<HTMLElement>('[data-results]')!;
  const update = () => display(form, output);
  form.addEventListener('submit', e => e.preventDefault());
  form.addEventListener('input', e => {
    if (e.target instanceof HTMLSelectElement && e.target.name === 'scenario') form.dataset.step = '0';
    if (form.dataset.tool) recordExperiment(form.dataset.tool);
    update();
  });
  form.addEventListener('input', () => {
    document.dispatchEvent(new CustomEvent('blossom:metric', { detail: { event: 'lab_experiment', tool: form.dataset.tool } }));
  }, { once: true });
  form.addEventListener('reset', () => {
    delete form.dataset.step;
    requestAnimationFrame(update);
  });
  form.querySelectorAll<HTMLButtonElement>('[data-coordinates], [data-move]').forEach(button => {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-disabled') === 'true') return;
      if (button.dataset.coordinates) {
        const [x, y] = button.dataset.coordinates.split(',');
        form.querySelector<HTMLInputElement>('[name=x]')!.value = x;
        form.querySelector<HTMLInputElement>('[name=y]')!.value = y;
      } else {
        form.dataset.step = String(Number(form.dataset.step) + Number(button.dataset.move));
      }
      form.dispatchEvent(new Event('input', { bubbles: true }));
    });
  });
  form.querySelectorAll<HTMLButtonElement>('[data-message]').forEach(button => {
    button.addEventListener('click', () => {
      const message = form.querySelector('textarea')!;
      message.value = button.dataset.message!;
      message.dispatchEvent(new Event('input', { bubbles: true }));
    });
  });
  update();
});
