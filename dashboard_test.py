from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image

with sync_playwright() as run:
 b=run.chromium.launch(channel='chrome',headless=False,args=['--headless=new'])
 p=b.new_page(viewport={'width':1440,'height':1010})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(4000)
 p.goto(Path("PackMind.html").resolve().as_uri())
 p.click('.theme button:nth-child(2)')
 def tab(i):p.locator('#tabs button').nth(i-1).click()
 def capture(f):
  p.screenshot(path=f+'.png',full_page=True)
  i=Image.open(f+'.png')
  i.thumbnail((940,720))
  i.save(f+'-small.png')
 tab(2)
 assert p.is_visible('#readChain')
 assert p.evaluate('chainState===null')
 tab(4)
 capture('value')
 assert p.inner_text('.lead .big')=='¥77.70'
 p.select_option('#referenceMode',index=1)
 assert p.inner_text('.lead .big')=='¥9.30'
 p.fill('#fee','100')
 assert p.is_visible('.big.red')
 p.fill('#compute','')
 assert p.is_disabled('#downloadReport')
 p.fill('#compute','1.2')
 p.fill('#fee','10')
 p.click('#source1')
 p.select_option('#rounds','10')
 p.click('#study')
 p.wait_for_function('!study.live')
 tab(4)
 p.click('#source1')
 assert p.evaluate('report.summary.orders.length')==10
 assert p.locator('.hist div').count()==7
 capture('distribution')
 def loadcsv(data):
  p.set_input_files('#csv',{'name':'pairs.csv','mimeType':'text/csv','buffer':('order_id,baseline_cny,packed_cny,extra_handling_cny\n'+data).encode()})
  p.wait_for_timeout(100)
 loadcsv('a,100,80,2\na,110,115,0')
 assert p.inner_text('#importError')
 loadcsv('a,100,80,2\nb,110,115,0')
 assert p.evaluate('report.summary.positive===1&&report.summary.net===4')
 assert p.evaluate('!report.summary.orders.some(row=>"id" in row)')
 p.set_viewport_size({'width':390,'height':844})
 p.click('#lang')
 assert p.evaluate('document.documentElement.scrollWidth<=390')
 assert not errors,errors
 print('Economics tests passed')
 b.close()
