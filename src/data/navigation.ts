import { useTranslations, type Lang } from '../i18n/utils.ts';

interface NavigationGroup {
  title:string;
  links:[string,string][];
}

export function navigationGroups(lang:Lang): NavigationGroup[] {
  const t=useTranslations(lang);
  const label=(zh:string,en:string)=>lang==='en'?en:zh;
  return [
    {title:label('文章與研究','Writing'), links:[
      ['/blog/',t('nav.blog')],
      ['/paper-reading/',t('nav.paperReading')],
      ['/notes/',t('nav.notes')],
      ['/blog/decisions/',label('工程決策紀錄','Engineering decisions')],
    ]},
    {title:label('專案實作','Projects'), links:[
      ['/projects/',label('全部專案','All projects')],
      ['/projects/#recent',label('近期投入','Current work')],
      ['/projects/#systems',label('代表案例','Selected case studies')],
      ['/journey/',t('nav.journey')],
    ]},
    {title:label('學習中心','Learn'), links:[
      ['/learn/',label('學習路徑','Learning paths')],
      ['/graph/',t('nav.graph')],
      ['/glossary/',t('nav.glossary')],
      ['/talks/',t('nav.talks')],
      ['/library/',t('nav.library')],
    ]},
    {title:label('實驗室','Lab'), links:[
      ['/lab/ai/',t('nav.aiLab')],
      ['/lab/',label('所有實驗與作品','All experiments')],
      ['/projects/clubhouse-games/',label('遊戲作品','Games')],
      ['/stickers/',t('nav.stickers')],
      ['/stickers/tools/',label('貼圖工具','Sticker tools')],
    ]},
    {title:label('關於我','About'), links:[
      ['/about/',t('nav.about')],
      ['/now/',label('近期動態','Now')],
      ['/contact/#speaking',label('演講紀錄','Speaking history')],
      ['/contact/',label('聯絡方式','Contact')],
    ]},
  ];
}
