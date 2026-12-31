const assert=require('node:assert/strict');
const {measure,indices,channels,nominalMean}=require('./science');
const s={wavelength:[1,2,3],reflectance:[0,0.5,1]};
const f={wavelength:s.wavelength,response:[0,1,2]};
assert.deepEqual(measure(s,f),{value:.75,coverage:1,uniform:.5});
assert.equal(measure(s,null),null);
assert.equal(measure(s,{...f,response:[0,0,0]}),null);
assert.equal(measure({...s,reflectance:[0,null,1]},f).value,null);
assert.equal(measure({...s,reflectance:[0,0,null]},{...f,response:[1,1,.001]}).value,null);
assert.equal(indices(s,'gf1',{}).NDWI,null);
const data=['vegetation_batch','water','soil','mineral','manmade'].flatMap(k=>require('./data/'+k+'.json'));
assert.equal(new Set(data.map(x=>x.id)).size,805);
const rows=['sensor,band,baseline,paired_count,mean_absolute_difference,max_absolute_difference'];
for(const sensor in channels){
 const table=require('./sensor/srf/'+sensor+'_srf.json').bands;
 const bands=require('./sensor/'+sensor+'.json').bands;
 for(const band of bands){
  const {id}=band;
  const results=data.map(s=>measure(s,table[id]));
  assert(results.every(Boolean));
  for(const baseline of ["full_grid","nominal"]){
  const d=results.map((x,i)=>({...x,uniform:baseline==="nominal"?nominalMean(data[i],band):x.uniform})).filter(x=>x.value!==null&&x.uniform!==null).map(x=>Math.abs(x.value-x.uniform));
  assert(d.length);
  rows.push([sensor,id,baseline,d.length,d.reduce((a,b)=>a+b)/d.length,Math.max(...d)].join(','));
  }
 }
 const sample=data.find(x=>x.name.includes('Oak-Leaf-1_fresh') && indices(x,sensor,table).NDWI!==null);
 if(sample) console.log(sensor,sample.id,sample.name,channels[sensor].map(k=>measure(sample,table[k]).value),indices(sample,sensor,table));
}
require('fs').writeFileSync('comparison.csv',rows.join('\n')+'\n');
