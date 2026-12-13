from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=False,args=['--headless=new'])
 page=b.new_page(viewport={'width':1440,'height':920})
 page.on('pageerror',lambda e: print(e))
 page.goto(Path('PackMind.html').resolve().as_uri())
 page.set_default_timeout(3000)
 page.click('#inspect')
 print(page.locator('.alert').inner_text())
 page.screenshot(path='collision.png')
 page.click('.alert button.push')
 assert page.evaluate('!isolatePair')
 page.click('.alert button.push')
 page.click('.rank')
 assert page.evaluate('result.rule==="square"')
 strip=Image.new('RGB',(1200,460),'white')
 for i in range(3):
  page.locator('.theme button').nth(i).click()
  page.locator(".view").screenshot(path="theme"+str(i)+".png")
  im=Image.open('theme'+str(i)+'.png')
  im.thumbnail((392,450))
  strip.paste(im,(i*400+4,4))
 strip.crop((0,0,1200,im.height+8)).save('themes.png')
 b.close()
Image.open('collision.png').crop((311,169,1058,755)).save('small.png')
