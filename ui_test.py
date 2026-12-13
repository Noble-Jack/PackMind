from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=False,args=['--headless=new'])
 page=b.new_page(viewport={'width':1440,'height':950})
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_default_timeout(3000)
 page.goto(Path('PackMind.html').resolve().as_uri())
 original=page.evaluate('JSON.stringify(result)')
 for i in range(3):
  page.locator('.layouts button').nth(i).click()
  page.locator('.theme button').nth(i).click()
  if i==1:page.click('#explode')
  page.wait_for_timeout(550)
  print(errors,page.evaluate('[spread,layout,theme]'))
  page.screenshot(path='layout'+str(i)+'.png')
  if i==1:
   assert page.evaluate('spread===0.75')
   page.locator('.view').screenshot(path='exploded.png')
  assert page.evaluate('JSON.stringify(result)')==original
 page.locator('#spread').press('End')
 assert page.evaluate('spread===1')
 page.click('#inspect')
 assert page.is_disabled('#explode') and page.evaluate('spread===0')
 page.locator('.rank').first.click()
 page.locator('.layouts button').first.click()
 page.click('#explode')
 page.wait_for_timeout(550)
 page.click('#explode')
 page.wait_for_timeout(550)
 assert page.evaluate('spread===0')
 page.reload()
 assert page.evaluate('theme===2')
 page.set_viewport_size({'width':390,'height':844})
 for i in range(3):
  page.locator('.layouts button').nth(i).click()
  assert page.evaluate('document.documentElement.scrollWidth<=390')
 assert not errors,errors
 b.close()
