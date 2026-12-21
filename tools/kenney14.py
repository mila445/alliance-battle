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
sounds={"click":"ui-audio/mouseclick1.ogg","open":"interface-sounds/open_002.ogg","close":"interface-sounds/close_002.ogg","build":"impact-sounds/impactMetal_medium_002.ogg","finish":"interface-sounds/confirmation_002.ogg","reward":"interface-sounds/glass_001.ogg","hire":"ui-audio/switch3.ogg","march":"sci-fi-sounds/doorOpen_000.ogg","victory":"digital-audio/highUp.ogg","defeat":"digital-audio/lowDown.ogg","error":"interface-sounds/error_002.ogg","coins":"impact-sounds/impactBell_heavy_001.ogg"}
import subprocess as sp, json
folder=pathlib.Path('audio14')
folder.mkdir(exist_ok=True)
def run(*args):
 return sp.run(['ffmpeg','-nostdin','-hide_banner','-y',*args],capture_output=True,text=True,check=True).stderr
total=0
for key,item in sounds.items():
 src=pathlib.Path('/tmp/kenney')/item
 tmp='/tmp/clip.wav'
 run('-i',str(src),'-ac','1','-ar','48000','-af','silenceremove=start_periods=1:start_threshold=-65dB,areverse,silenceremove=start_periods=1:start_threshold=-65dB,areverse',tmp)
 import wave
 with wave.open(tmp) as f: seconds=f.getnframes()/f.getframerate()
 def loud(path,filters=''):
  log=run('-i',str(path),'-af',filters+'loudnorm=I=-16:print_format=json','-f','null','-')
  return float(json.loads(log[log.rindex('{'):log.rindex('}')+1])['input_i'])
 fade=f'afade=t=out:st={max(0,seconds-.025)}:d=0.025,'
 gain=-16-loud(tmp,fade+'apad=pad_dur=0.4,')
 dest=folder/(key+'.ogg')
 for i in range(3):
  run('-i',tmp,'-af',fade+'volume='+str(gain)+'dB','-c:a','libopus','-b:a','56k',str(dest))
  measured=loud(dest,'apad=pad_dur=0.4,')
  if abs(measured+16)<.45:break
  gain+=-16-measured
 size=dest.stat().st_size
 print(key,item,size,measured,flush=True)
 assert size<=30000 and abs(measured+16)<1
 total+=size
assert total<=1500000
(folder/'LICENSE.txt').write_text('Kenney CC0 1.0 — https://creativecommons.org/publicdomain/zero/1.0/\n'+''.join(k+'.ogg — https://kenney.nl/assets/'+v.split('/')[0]+' — '+v.split('/')[1]+'\n' for k,v in sounds.items()))
