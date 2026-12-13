from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
def read(name):
 return Path(name).read_text(encoding='utf-8-sig')
html=read('index.html').replace('<link rel="stylesheet" href="light.css">','<style>'+read('light.css')+'</style>')
for f in ('market.js','model.js','lab.js','cad.js','engine.js','options.js','dashboard.js','testnet.js','network.js','viewer.js','cases.js','benchmark.js','public-ui.js','arena.js'):
 html=html.replace('<script src="'+f+'"></script>','<script>'+read(f)+'</script>')
Path('PackMind.html').write_text(html,encoding='utf-8')
with ZipFile('../PackMind-MVP.zip','w',ZIP_DEFLATED) as z:
 for f in 'PackMind.html index.html light.css market.js model.js train.js lab.js cad.js dashboard.js testnet.js Pilot.md pilot-template.csv dashboard_test.py engine.js options.js network.js viewer.js cases.js benchmark.js public-ui.js instances.py input-only.zip GPL-3.0.txt Benchmark.md Benchmark-results.json benchmark_test.js benchmark_ui_test.py arena.js test.js README.md Demo.md smoke.py ui_test.py lab_test.py features_test.py compare.py preview.png build.py'.split():
  z.write(f,'PackMind/'+f)
