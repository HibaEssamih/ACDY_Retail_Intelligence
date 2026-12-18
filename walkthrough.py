import os,tempfile
out=tempfile.mkdtemp()
errors=[]
from playwright.sync_api import sync_playwright
pw=sync_playwright().start()
b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
p=b.new_page(viewport={'width':1440,'height':900})
p.on('pageerror',lambda e:errors.append(str(e)))
p.on('console',lambda e:print(e.text[:250]) if e.type=='error' else None)
p.set_default_timeout(12000)
p.goto('http://127.0.0.1:3000/demo',timeout=60000)
p.wait_for_timeout(2500)
print(p.locator('body').inner_text()[:300])
p.screenshot(path=out+'/d.png')
def go(i):p.locator('.nav'+str(i)+' button').click();p.wait_for_timeout(270)
def btn(t):return p.get_by_role("button",name=t,exact=True).first
def click(t):btn(t).click()

os.makedirs('screenshots',exist_ok=True)
for i in range(12):
 go(i)
 p.screenshot(path='screenshots/%02d.png'%i)
 print(i,p.locator('h1').inner_text())
for w,h in [(1920,1080),(1366,768),(1280,800),(390,844),(1440,900)]:
 p.set_viewport_size({'width':w,'height':h})
 go(0)
 assert p.evaluate('document.body.scrollWidth')<=w
 p.screenshot(path=out+'/%s.png'%w)
go(2)
for sel in p.locator('.atlas .stack select').all():
 sel.select_option(index=1)
 p.wait_for_timeout(160)
 sel.select_option(index=0)
for i in [1,2,3,4,5,0]:
 p.locator('.atlas section:last-child select').first.select_option(index=i)
 p.wait_for_timeout(300)
p.locator('.atlas .stack select').first.select_option(label='Maârif')
p.locator('.atlas .stack select').nth(1).select_option(label='Premium')
assert p.locator('.pin').count()==4
with p.expect_download() as dx:click('Excel · 4')
dx.value.save_as(out+'/filtered.xlsx')
p.locator('.pin').first.click()
print(p.locator('.drawer').inner_text()[:180]);p.keyboard.press('Escape')
p.locator('.atlas section:last-child select').last.select_option(index=2)
p.locator('.geo').click(position={'x':300,'y':200})
p.wait_for_timeout(400)
assert p.locator('path.leaflet-interactive').count()==1
click('Réinitialiser les filtres')
go(8);p.locator('tbody tr').first.click()
click('Vérification manuelle')
p.locator('.drawer input').first.fill('Test interne')
p.locator('.drawer input').nth(2).fill('Contrôle simulé')
p.locator('.drawer .primary').click()
p.wait_for_timeout(400)
go(0);print(p.locator('.metrics').inner_text())
go(5)
assert p.locator('table').first.locator('th').count()==4
go(6)
assert p.locator('table').first.locator('th').count()==3
go(7)
for q in p.locator('.item').all():
 q.click()
 assert p.locator('.split p').count()
p.locator('.item').first.click();print(p.locator('.split p').first.inner_text())
go(10)
for typ in ['CSV','XLSX','PDF']:
 with p.expect_download(timeout=20000) as d:click('Générer '+typ)
 d.value.save_as(out+'/report.'+typ.lower())
 print('export',typ)
go(1)
click('Nouvelle étude')
p.locator('.drawer input').first.fill('Contrôle QA')
for i in range(4):click('Continuer')
click('Lancer l’analyse')
p.get_by_role('heading',name='Contrôle QA',exact=True).wait_for()
print('creation OK')
go(3)
for ext in ['csv','xlsx']:
 click('Importer')
 p.locator('input[type=file]').set_input_files(out+'/report.'+ext)
 p.locator('.drawer article').wait_for()
 print(ext,p.locator('.drawer article').inner_text())
 if ext=='csv':
  click('Confirmer l’import')
  p.locator('.drawer').wait_for(state='hidden')
  p.reload();p.wait_for_timeout(1200)
  print('persisted',p.locator('section h3').first.inner_text())
 else:p.keyboard.press('Escape')
go(8)
p.on('dialog',lambda d:d.accept())
click('Fusionner')
p.wait_for_timeout(500)
print('merge OK')
go(1)
p.locator('article').filter(has_text='Contrôle QA').last.get_by_text('Supprimer').click()
p.wait_for_timeout(600)
print('delete OK')
b.close()
print('QA',out,errors)
assert not errors

