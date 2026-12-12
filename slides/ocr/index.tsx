import React, { useState } from 'react';
import { Scene, Pick, useText } from '../frame';

export const meta = { title: '兩個 500，哪個才是實收？' };
export const notes = [
  '先請觀眾猜程式抓了哪一行。',
  '拆成兩筆，看看哪個數字變了。',
  '逐步檢查來源區域。',
  '換版型再驗一次。',
];

function Receipt({ page }: { page: number }) {
  const t = useText();
  const [sample, setSample] = useState(page === 2 ? 2 : 0);
  const [step, setStep] = useState(0);
  const [fixed, fix] = useState(false);
  const table = sample !== 1;
  const split = sample === 2;
  const amount = split && !fixed ? 300 : 500;
  const source = fixed || !table ? t('實收', 'Paid') : t('檢查費', 'Exam');
  const stages = [t('定位', 'Locate'), t('辨識', 'Read'), t('欄位對應', 'Map')];
  const titles = [
    t('把一筆費用拆成兩筆', 'Split one charge into two'),
    t('從紙上的一行到 JSON', 'From one line to JSON'),
    t('換張收據，規則還管用嗎？', 'Will the rule survive a new layout?'),
  ];
  if (page === 0)
    return (
      <Scene
        label="01   /   OCR   ·   01"
        title={t('哪個才是實收？', 'Which amount was paid?')}
        hint={
          step
            ? t(
                '程式抓了檢查費。金額剛好一樣，所以測試通過了。',
                'The code chose the exam fee. Equal amounts hid the bug.',
              )
            : t(
                '程式讀到 500。光看數字，能確定它抓對了嗎？',
                'The program read 500. Is the number alone enough?',
              )
        }
      >
        <div className="twins" aria-live="polite">
          <div className={step ? 'scan wrong' : ''}>
            <strong>500</strong>
            <small>{step ? t('檢查費 · 程式選取', 'Exam · selected') : '01'}</small>
          </div>
          <i aria-hidden="true">{step ? '↔' : '='}</i>
          <div>
            <strong>500</strong>
            <small>{step ? t('實收 · 正確欄位', 'Paid · correct field') : '02'}</small>
          </div>
        </div>
        <button onClick={() => setStep(step ? 0 : 1)}>
          {step ? t('再看一次', 'Reset') : t('揭曉來源', 'Reveal source')}　↗
        </button>
      </Scene>
    );
  return (
    <Scene
      label={'01   /   OCR   ·   0' + (page + 1)}
      title={titles[page - 1]}
      hint={
        [
          t(
            '實收仍是 500。只要兩個欄位的值不同，就能看出抓錯位置。',
            'The total stays at 500. Different values expose the wrong field.',
          ),
          t(
            '先確認裁切區域包含「實收」，再檢查文字和欄位。',
            'Check that the crop includes the Paid label before checking the text and field.',
          ),
          t(
            '試試「兩筆明細」並切換規則。測試也要驗證數字來自哪一行。',
            'Try two charges and switch rules. Test the source line as well as the number.',
          ),
        ][page - 1]
      }
    >
      <div className="receipt">
        {<span aria-hidden="true" className="beam" key={sample + '-' + fixed + '-' + step} />}
        <b>✳　{t('花花醫院', 'Bloom Clinic')}</b>
        <small>RECEIPT　/　00{sample + 1}</small>
        {table && (
          <div className={page !== 2 && !fixed ? 'scan' : ''}>
            {t('檢查費', 'Exam')}
            <strong>{split ? 300 : 500}</strong>
          </div>
        )}
        {split && (
          <div className="added">
            {t('掛號費', 'Registration')}
            <strong>200</strong>
          </div>
        )}
        <div className={fixed || !table || page === 2 ? 'scan total' : 'total'}>
          {t('實收', 'Paid')}
          <strong>500</strong>
        </div>
      </div>
      <div aria-live="polite">
        {page === 1 && (
          <Pick
            items={[t('一筆', 'One charge'), t('拆成兩筆', 'Split charge')]}
            value={split ? 1 : 0}
            change={(i) => setSample(i * 2)}
          />
        )}
        {page === 3 && (
          <>
            <Pick
              items={[t('一筆明細', 'One charge'), t('無表格', 'No table'), t('兩筆明細', 'Two charges')]}
              value={sample}
              change={setSample}
            />
            <Pick
              items={[t('取第一筆金額', 'First amount'), t('依實收標籤', 'Paid label')]}
              value={+fixed}
              change={(i) => fix(!!i)}
            />
          </>
        )}
        {page === 2 ? (
          <>
            <Pick items={stages} value={step} change={setStep} />
            <pre key={step}>
              {
                [
                  t('框選底部實收區', 'Crop the Paid row'),
                  t('辨識文字 → 實收 500', 'Text → Paid 500'),
                  '{ "receivedAmount": 500 }',
                ][step]
              }
            </pre>
          </>
        ) : (
          <>
            <pre key={'amount' + amount}>{'{ "receivedAmount": ' + amount + ' }'}</pre>
            <b className="metric" key={amount}>
              {amount} {amount === 500 ? '=' : '≠'} 500
            </b>
            {
              <p className="source" key={source}>
                {t('來源', 'Source')} → {source}
              </p>
            }
          </>
        )}
      </div>
    </Scene>
  );
}

export default [0, 1, 2, 3].map(
  (page) =>
    function OCR() {
      return <Receipt page={page} />;
    },
);
