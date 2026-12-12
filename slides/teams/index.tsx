import React, { useState } from 'react';
import { Scene, Pick, Network, useText } from '../frame';
import deck from './metadata';

export const meta = { title: deck.zh };
export const notes = deck.pages.map(p => p.text.zh);

function Trace({ step }: { step: number }) {
  const t = useText();
  const [choice, select] = useState(0);
  const { title, text } = deck.pages[step]!;
  const options = [
    [t('草稿','Draft'), t('發布','Publish')],
    [t('寄去哪？','Email?'), t('表單呢？','Form?')],
    [t('舊對話','Old chat'), t('新對話','New chat')],
    [t('引用 v1','Cite v1'), t('引用 v2','Cite v2')],
  ][step]!;
  const source = ['FAQ', t('查詢','Query'), 'v2', t('填表','Form')][step]!;
  const result = step === 3 ? (choice ? t('通過','Pass') : t('重查','Fail'))
    : choice ? t('填表','Form') : t('寄信','Email');
  return (
    <Scene label={'04 / Teams · 0' + (step + 1)} title={t(title.zh, title.en)} hint={t(text.zh, text.en)}>
      <Pick items={options} value={choice} change={select} />
      <div aria-live="polite">
        <Network paths={step === 2 ? options : ['v1', 'v2']} active={choice} source={source} end={result} />
      </div>
    </Scene>
  );
}

export default deck.pages.map((_, step) => function Teams() {
  return <Trace step={step} />;
});
