from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=False,args=['--headless=new'])
 page=b.new_page(viewport={'width':1366,'height':850})
 page.on('pageerror',lambda e: print(e))
 page.goto(Path('index.html').resolve().as_uri())
 page.screenshot(path='preview.png')
 for f in ['list','bounds','mass','collision']:
  page.select_option('#fault',f)
  print(page.locator('.last div.red').inner_text())
 page.click('#lang')
 page.click('#run')
 page.click('button[onclick="finishRound()"]')
 page.click('#tabs button:first-child')
 assert '27.8%' in page.locator('.metrics').inner_text()
 page.goto(Path('PackMind.html').resolve().as_uri())
 page.select_option('#scenario',index=2)
 assert all('0.0%' in x for x in page.locator('.rank').all_inner_texts())
 for i in range(5): page.fill('#q'+str(i),'1')
 page.click('#run')
 page.click('button[onclick="finishRound()"]')
 page.click('#tabs button:first-child')
 print(page.locator('#fault').inner_html(),page.locator('h3').first.inner_text()); assert page.locator('#fault option').nth(3).evaluate('(x)=>x.disabled')
 print('offline checks passed')
 b.close()



