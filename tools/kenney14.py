from playwright.sync_api import sync_playwright
pw=sync_playwright().start()
browser=pw.chromium.launch()
page=browser.new_page()
import urllib.request as http, html, re, zipfile, io, pathlib
for pack in ['interface-sounds','ui-audio','impact-sounds','sci-fi-sounds','digital-audio']:
 try:
  page.goto('https://kenney.nl/assets/'+pack,wait_until='domcontentloaded')
  page.locator('.asset-download a[href="#inline-download"]').first.click(timeout=7000)
  with page.expect_download(timeout=20000) as download:
   page.locator('#donate-text').click(timeout=5000)
  z=zipfile.ZipFile(download.value.path())
  target=pathlib.Path('/tmp/kenney')/pack
  target.mkdir(parents=True,exist_ok=True)
  names=[]
  for name in z.namelist():
   if name.lower().endswith(('.ogg','.wav','.mp3')) and '__MACOSX' not in name:
    out=target/pathlib.Path(name).name
    out.write_bytes(z.read(name))
    names.append(out.name)
  print(pack,sorted(names),flush=True)
 except Exception as error:print(pack,type(error).__name__,str(error)[:90])
browser.close()
pw.stop()
