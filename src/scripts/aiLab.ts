import { accuracy, cost, questions, ranking, retrieve, route } from '../utils/aiLab';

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

function display(form: HTMLFormElement, output: HTMLElement) {
  const values = new FormData(form);
  const value = (key: string) => String(values.get(key) ?? '');
  const n = (key: string) => Number(value(key));
  const fragment = document.createDocumentFragment();
  const tool = form.dataset.tool;
  const invalid = t('請確認每個欄位的數字與範圍。', 'Check each number and its allowed range.');
  if (tool === 'retrieval') {
    form.querySelectorAll<HTMLElement>('[data-value]').forEach(item => {
      item.textContent = value(item.dataset.value!);
    });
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
      const bar = node('meter', '');
      bar.value = hit.score;
      bar.setAttribute('aria-hidden', 'true');
      item.append(row(hit.id, percent.format(hit.score)), bar, node('p', hit.text),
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
      row(t('嚴格準確率', 'Strict accuracy'), percent.format(result.strict)),
      row(t('加權準確率', 'Weighted accuracy'), percent.format(result.weighted))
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
          row(t('每月', 'Monthly'), fmt(model.monthly)),
          row(t('每月快取節省', 'Monthly cache savings'), fmt(model.saved)));
      });
    }
  }
  output.replaceChildren(fragment);
}

root?.querySelectorAll<HTMLFormElement>('form[data-tool]').forEach(form => {
  const output = form.parentElement!.querySelector<HTMLElement>('[data-results]')!;
  const update = () => display(form, output);
  form.addEventListener('submit', e => e.preventDefault());
  form.addEventListener('input', update);
  form.addEventListener('input', () => {
    document.dispatchEvent(new CustomEvent('blossom:metric', { detail: { event: 'lab_experiment', tool: form.dataset.tool } }));
  }, { once: true });
  form.addEventListener('reset', () => requestAnimationFrame(update));
  form.querySelectorAll<HTMLButtonElement>('[data-message]').forEach(button => {
    button.addEventListener('click', () => {
      const message = form.querySelector('textarea')!;
      message.value = button.dataset.message!;
      message.dispatchEvent(new Event('input', { bubbles: true }));
    });
  });
  update();
});
