import React, { useState } from 'react';
import { Network, Scene, Pick, useText } from '../frame';

export const meta = { title: '改一句話，還能走 FAQ 嗎？' };
export const notes = [
  '兩題都提到重設密碼。',
  '切換規則，看看已經試過的人會收到什麼。',
  '邀請觀眾輸入不同問法。',
  '延遲與品質要分開驗證。',
];

function Route({ page }: { page: number }) {
  const t = useText();
  const examples = [
    t('密碼怎麼重設？', 'How do I reset my password?'),
    t('我重設了密碼，為什麼還是不能登入？', 'I reset my password. Why can’t I log in?'),
    t('帳號被鎖了', 'My account is locked'),
  ];
  const [query, setQuery] = useState(examples[page === 1 ? 1 : 0]!);
  const [strict, setStrict] = useState(page === 2 ? 1 : 0);
  const clean = query
    .trim()
    .toLowerCase()
    .replace(/[？?。!！]+$/, '');
  const match = /密碼|password/.test(clean) && /重設|reset/.test(clean);
  const faq = strict
    ? [
        '密碼怎麼重設',
        '怎麼重設密碼',
        '如何重設密碼',
        'how do i reset my password',
        'how to reset my password',
      ].includes(clean)
    : match;
  return (
    <Scene
      label={'02   /   RAG   ·   0' + (page + 1)}
      title={
        [
          t('同一個關鍵字，兩種需求。', 'One keyword. Two intentions.'),
          t('已經試過，還要再教一次？', 'Repeat the same advice?'),
          t('你的問句走哪條路？', 'Where will your question go?'),
        ][page]
      }
      hint={
        [
          t(
            '切換問句。只看「密碼」和「重設」，兩個人都會拿到同一份說明。',
            'Switch questions. Both contain “password” and “reset”, so both get the same guide.',
          ),
          t(
            '切換到白名單，讓已經試過的人有機會說明卡在哪裡。',
            'Switch to the allowlist so a follow-up can reach query analysis.',
          ),
          t(
            '白名單只收幾種固定問法。這裡只模擬分流，省下的是查詢分析這一步。',
            'Only a few phrases are allowlisted. This local demo skips query analysis on a match.',
          ),
        ][page]
      }
    >
      <div>
        {page === 2 && (
          <label>
            {t('輸入問題', 'Ask a question')}
            <textarea value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
        )}
        <Pick
          items={examples.slice(0, page === 2 ? 3 : 2)}
          value={examples.indexOf(query)}
          change={(i) => setQuery(examples[i]!)}
        />
      </div>
      <div aria-live="polite">
        {page > 0 && (
          <Pick
            items={[t('關鍵字', 'Keywords'), t('白名單', 'Allowlist')]}
            value={strict}
            change={setStrict}
          />
        )}
        <div className="routing" key={[strict, !!clean, faq, examples.indexOf(query)].join('-')}>
          <Network
            source={strict ? t('白名單', 'Allowlist') : t('關鍵字', 'Keywords')}
            paths={['FAQ', t('模型分析', 'Analysis')]}
            active={!clean ? -1 : faq ? 0 : 1}
          />
          <div className="flow">
            <b>
              {!clean
                ? t('等待輸入', 'Waiting')
                : faq
                  ? t('命中規則 → FAQ', 'Match → FAQ')
                  : t('交給模型分析', 'Query analysis')}
            </b>
            {clean && (
              <div>
                {faq
                  ? t('開啟員工入口，點選「重設密碼」。', 'Open the staff portal and select Reset password.')
                  : t('下一步可能是補問或檢索文件。', 'Possible next step: clarify or retrieve documents.')}
              </div>
            )}
          </div>
        </div>
      </div>
    </Scene>
  );
}

function Timing() {
  const t = useText();
  const [metric, change] = useState(0);
  const values = metric ? [6.28, 5.636] : [3.63, 2.606];
  return (
    <Scene
      label="02   /   RAG   ·   04"
      title={t('省下的時間，量在哪裡？', 'Which latency improved?')}
      hint={t(
        '開發環境直接執行 100 題。要比較品質，還得用同一批題目逐題評分。',
        '100 development queries run directly through the workflow. Score both versions on the same set to compare quality.',
      )}
    >
      <div>
        <Pick value={metric} change={change} items={[t('平均', 'Mean'), 'P95']} />
        <b className="metric" key={metric}>
          −{(values[0]! - values[1]!).toFixed(3)} s
        </b>
      </div>
      <div>
        {values.map((n, i) => (
          <div key={i}>
            {i ? t('規則優先', 'Rule first') : t('v23 基準', 'v23 baseline')} · {n.toFixed(3)} s
            <div className="bar" style={{ width: (n / 6.28) * 100 + '%' }} />
          </div>
        ))}
      </div>
    </Scene>
  );
}
export default [
  ...[0, 1, 2].map(
    (page) =>
      function RAG() {
        return <Route page={page} />;
      },
  ),
  Timing,
];
