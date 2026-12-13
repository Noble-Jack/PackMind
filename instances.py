"""Read only the twelve Input/3dBPP_N.txt files. No third-party scripts run."""
import hashlib, re, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DOI = '10.17632/y258s6d939.3'
URL = 'https://data.mendeley.com/public-api/zip/y258s6d939/download/3'

def parse(i, raw):
    text = raw.decode('utf-8-sig').replace('\r','')
    def field(key):
        return re.search('^# '+key+r': *(.*)$', text, re.M)[1]
    def nums(s):
        return list(map(int, re.findall(r'\d+', s)))
    def pairs(s):
        return [list(map(int,m)) for m in re.findall(r'\((\d+),\s*(\d+)\)',s)]
    specs = [nums(row) for row in text.splitlines() if re.match(r'^\s*\d+\s+',row)]
    if len(specs)!=10 or any(len(r)!=6 for r in specs):
        raise ValueError('Unexpected v3 input: '+str(i))
    relative = text.split('# Relative pos:')[1].split('# Incompatibilities:')[0]
    return dict(name='BPP-%02d'%i, specs=specs,
        size=nums(field(r'Bin dimensions .*?')), max_bins=int(field('Max num of bins')),
        cap=int(field('Max weight') or 0), below=pairs(relative),
        apart=pairs(field('Incompatibilities')), together=pairs(field('Positive affinities')),
        target=nums(field('Center of mass')),sha256=hashlib.sha256(raw).hexdigest())

def public():
    with zipfile.ZipFile(ROOT/'input-only.zip') as z:
        for i in range(1,13):
            key, = [s for s in z.namelist() if s.endswith('/Input/3dBPP_%d.txt'%i)]
            yield parse(i,z.read(key))

if __name__=='__main__':
    import json
    content='const publicCases='+json.dumps(list(public()))+"\nif(typeof module!=='undefined')module.exports=publicCases\n"
    (ROOT/'cases.js').write_text(content,encoding='utf8')
