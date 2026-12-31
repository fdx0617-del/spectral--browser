import json,re
from pathlib import Path
for sensor,src in [('sentinel2','S2A_MSI'),('gf1','GF1_WFV1')]:
 bands={}
 for line in Path('sensor/raw/'+src+'.txt').read_text().splitlines():
  m=re.search('BAND (\\w+)',line)
  if m:
   b=bands['B'+m[1]]=dict(wavelength=[],response=[])
  elif line.strip() and not line.startswith(('#',';')):
   w,r=map(float,line.split()[:2])
   assert r>=0 and (not b['wavelength'] or w>b['wavelength'][-1]),line
   b['wavelength'].append(w)
   b['response'].append(r)
 Path('sensor/srf/'+sensor+'_srf.json').write_text(json.dumps(dict(source='https://github.com/acolite/acolite/blob/main/data/RSR/'+src+'.txt',wavelength_unit='nm',bands=bands)))
