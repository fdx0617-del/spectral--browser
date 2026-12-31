// Current samples and response tables use aligned 1 nm grids. Reject other grids.
const channels = {
  landsat8: ['B3','B4','B5'],
  sentinel2: ['B3','B4','B8'],
  gf1: ['B2','B3','B4']
};
function aligned(x,y) {
  return Array.isArray(x) && Array.isArray(y) && x.length===y.length &&
    x.length>1 && x.every((v,i)=>Number.isInteger(v) && v===x[0]+i);
}
function measure(sample,srf) {
  if (!srf || !aligned(srf.wavelength,srf.response) ||
      !aligned(sample.wavelength,sample.reflectance)) return null;
  const {wavelength:w,response:r}=srf;
  let total=0, valid=0, weighted=0, flat=0, complete=true;
  for(let i=0;i<r.length;i++){
    if(!Number.isFinite(r[i]) || r[i]<0) return null;
    // Composite trapezoid on the supplied grid, endpoints have half weight.
    const t=(i===0 || i===r.length-1)?0.5:1;
    const y=sample.reflectance[w[i]-sample.wavelength[0]];
    total+=t*r[i];
    if(!Number.isFinite(y)){complete=false; continue;}
    valid+=t*r[i];
    weighted+=t*r[i]*y;
    flat+=t*y;
  }
  if(!total) return null;
  return {coverage: valid/total, value:valid===total?weighted/total:null,
          uniform:complete?flat/(r.length-1):null};
}
function indices(sample,sensor,table){
  const [g,r,n]=channels[sensor].map(k=>measure(sample,table?.[k])?.value);
  const ratio=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&a+b!==0?(a-b)/(a+b):null;
  return {NDWI:ratio(g,n),NDVI:ratio(n,r)};
}
if(typeof module!=='undefined') module.exports={measure,indices,channels};

// Arithmetic mean of all 1 nm samples within the nominal limits, inclusive.
function nominalMean(sample,band){
  if(!aligned(sample.wavelength,sample.reflectance)) return null;
  let sum=0;
  for(let i=band.min;i<=band.max;i++){
    const v=sample.reflectance[i-sample.wavelength[0]];
    if(!Number.isFinite(v)) return null;
    sum+=v;
  }
  return sum/(band.max-band.min+1);
}
if(typeof module!=='undefined') module.exports.nominalMean=nominalMean;
