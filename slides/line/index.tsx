import React, { useState } from 'react';
import { Network, Scene, Pick, useText } from '../frame';

export const meta = { title: '一則 LINE 訊息的旅程' };
export const notes = [
  '替同一段新聞換個動詞。',
  '追蹤不同子流程的交接點。',
  '測試短、長、空三種輸出。',
  '換一個分支，看看大家共用的錯誤。',
];

function Journey({ page }: { page: number }) {
  const t = useText();
  const tasks = [t('整理新聞', 'Summarize'), t('查證新聞', 'Verify'), t('查文件', 'Search docs')];
  const [task, route] = useState(page === 1 ? 1 : 0);
  const [run, replay] = useState(0);
  const [mode, resize] = useState(page === 3 ? 2 : 0);
  const [safe, guard] = useState(0);
  const sample = [
    t('市立圖書館將延長開放時間。', 'The city library will extend its hours.'),
    t('尚缺官方公告，無法確認。', 'Unconfirmed without an official notice.'),
    t('借閱辦法列出各分館開放時間。', 'The borrowing guide lists branch hours.'),
  ][task]!;
  const parts = mode === 2 ? [] : Array.from(sample);
  const limit = mode === 1 ? Math.ceil(parts.length / 7) : Math.max(parts.length, 1);
  const messages = Array.from({ length: Math.ceil(parts.length / limit) }, (_, i) =>
    parts.slice(i * limit, (i + 1) * limit).join(''),
  );
  const output = messages.length > 5 ? [...messages.slice(0, 4), messages.slice(4).join('')] : messages;
  if (safe && !output.length)
    output.push(t('找不到結果，請補充關鍵字。', 'No results. Please add a keyword.'));
  return (
    <Scene
      label={'03   /   LINE × n8n   ·   0' + (page + 1)}
      title={
        [
          t('同一段新聞，交給誰？', 'Same story, different requests'),
          t('三條路，一個出口。', 'Three paths. One way out.'),
          t('長文怎麼送回聊天室？', 'How does a long reply fit?'),
          t('工作成功，聊天室卻空白？', 'Success, but no reply?'),
        ][page]
      }
      hint={
        [
          t(
            '換個動詞，觀察同一段新聞被分派到哪裡。',
            'Change the verb and watch the same story take another path.',
          ),
          t(
            '這裡展示 19 個子流程中的三種任務。路由選任務，轉接器負責交付。',
            'Three tasks from 19 subflows. The router selects a task and the adapter formats the reply.',
          ),
          t(
            '示範用較短的切段長度模擬長文，超過五段就把剩餘內容併入第五則。',
            'Short chunks simulate a long answer. This demo merges overflow into the fifth message.',
          ),
          t(
            '換個任務再試。共用轉接器的空值處理會影響每一條分支。',
            'Try another task. Every branch shares the same empty-result handling.',
          ),
        ][page]
      }
    >
      <div>
        {page === 0 && (
          <p className="bubble">
            {t('「市圖下週起延長開放時間」', '“City library to extend hours next week”')}
          </p>
        )}
        <Pick items={tasks.slice(0, page === 0 ? 2 : 3)} value={task} change={route} />
        {page === 1 && (
          <button onClick={() => replay(run + 1)}>↻ {t('重播訊息路徑', 'Replay handoffs')}</button>
        )}
        {page === 2 && (
          <Pick
            items={[t('短答', 'Short'), t('模擬長文', 'Long'), t('空值', 'Empty')]}
            value={mode}
            change={resize}
          />
        )}
        {page === 3 && (
          <Pick
            items={[t('直接傳遞', 'Pass through'), t('加上備援回覆', 'Add fallback')]}
            value={safe}
            change={guard}
          />
        )}
      </div>
      <div aria-live="polite">
        {page < 2 ? (
          <div className="journey" key={task + '-' + run}>
            <Network paths={tasks.slice(0, page === 0 ? 2 : 3)} active={task} source="Gemini" end="Adapter" />
            <p className="delivered">
              <small>LINE　↳　</small>
              {sample}
            </p>
          </div>
        ) : (
          <>
            <b>Result Adapter　→　{output.length} / 5</b>
            {output.map((s, i) => (
              <div
                key={task + '-' + mode + '-' + i}
                className="bubble"
                style={{ animationDelay: i * 145 + 'ms' }}
              >
                {s}
              </div>
            ))}
            {!output.length && <p>{t('聊天室沒有收到訊息。', 'Nothing reached the chat.')}</p>}
          </>
        )}
      </div>
    </Scene>
  );
}
export default [0, 1, 2, 3].map(
  (page) =>
    function LINE() {
      return <Journey page={page} />;
    },
);
