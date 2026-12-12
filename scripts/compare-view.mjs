import assert from 'node:assert/strict';
import { existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

// Compare rendered pixels, not PNG metadata. Retain the previous image and
// a mask for review whenever more than 0.5% of the viewport changes.
export function createComparison(out) {
  const current=join(out,'current');
  const previous=join(out,'baseline');
  const changes=join(out,'changes');
  for(const path of [current,changes]) mkdirSync(path,{recursive:true});
  const report=[];
  async function capture(page,file) {
    const path=join(current,file);
    const old=join(previous,file);
    await page.screenshot({path});
    if (!existsSync(old)) return report.push({file,state:'new'});
    const [a,b]=await Promise.all([old,path].map(p=>sharp(p).removeAlpha().raw().toBuffer({resolveWithObject:true})));
    assert.equal(a.info.width,b.info.width);
    assert.equal(a.info.height,b.info.height);
    const mask=Buffer.alloc(a.info.width*a.info.height);
    let count=0;
    for(let i=0;i<mask.length;i++){
      for(let c=0;c<3;c++) if(Math.abs(a.data[i*3+c]-b.data[i*3+c])>32) {
        mask[i]=255;
        count++;
        break;
      }
    }
    const fraction=count/mask.length;
    report.push({file,state:fraction>.005?'review':'stable',fraction});
    if(fraction>.005) {
      copyFileSync(old,join(changes,'before-'+file));
      await sharp(mask,{raw:{width:a.info.width,height:a.info.height,channels:1}}).png().toFile(join(changes,'mask-'+file));
    }
  }
  return {capture, report};
}
