from pathlib import Path
import json
from playwright.sync_api import sync_playwright
from PIL import Image
with sync_playwright() as runner:
    b=runner.chromium.launch(channel='chrome',headless=False,args=['--headless=new'])
    p=b.new_page(viewport={'width':1440,'height':1020})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(7000)
    p.goto(Path('PackMind.html').resolve().as_uri())
    assert p.locator('#tabs button').count()==4
    p.click('.theme button:nth-child(1)')
    p.click('#tabs button:nth-child(3)')
    p.click('#publicEntry')
    p.click('#benchmark')
    p.wait_for_function('!inProgress&&publicRows.length===12')
    assert p.locator('.caseCell').count()==48
    assert p.locator('.caseCell.pass').count()==7
    p.click('[onclick="pickCase(10,3)"]')
    assert p.locator('#caseCanvas').count()==0
    p.click('[onclick="pickCase(2,2)"]')
    assert p.evaluate('publicRows[2].results[2].unsupported.length')==23
    p.click('[onclick="pickCase(2,3)"]')
    p.screenshot(path='benchmark-preview.png',full_page=True)
    i=Image.open('benchmark-preview.png')
    i.thumbnail((880,690))
    i.save('benchmark-small.png')
    p.click('[onclick="pickCase(11,2)"]')
    p.click('[onclick="changeCaseBox(1)"]')
    assert p.evaluate('caseBox')==1
    with p.expect_download() as download:
        p.click('#exportBench')
    assert download.value.suggested_filename.endswith('.json')
    exported=json.loads(download.value.path().read_text(encoding='utf8'))
    reference=json.loads(Path('Benchmark-results.json').read_text(encoding='utf8'))
    for report in (exported,reference):
        for row in report['data']:
            for result in row['results']:
                assert result.pop('ms')>=0
    assert exported==reference
    p.click('#lang')
    p.set_viewport_size({'width':390,'height':844})
    assert p.evaluate('document.documentElement.scrollWidth<=390')
    assert not errors,errors
    b.close()
    print('benchmark UI passed')
