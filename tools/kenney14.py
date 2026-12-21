import urllib.request as http, html, re, zipfile, io, pathlib
for pack in ['interface-sounds','ui-audio','impact-sounds','sci-fi-sounds','digital-audio']:
 try:
  doc=http.urlopen('https://kenney.nl/assets/'+pack,timeout=20).read().decode()
  if pack=='interface-sounds':print(re.findall(r'.{0,70}(?:download|\.zip).{0,150}',doc,re.I)[:12])
  from urllib.parse import urljoin,urlparse
  links=[urljoin('https://kenney.nl/',url) for url in re.findall(r'''["']([^"'<> ]+?\.zip(?:\?[^"']*)?)["']''',doc)]
  links=[u for u in links if urlparse(u).hostname=='kenney.nl' or urlparse(u).hostname.endswith('.kenney.nl')]
  print(pack,len(links),flush=True)
  if not links:continue
  z=zipfile.ZipFile(io.BytesIO(http.urlopen(html.unescape(links[0]),timeout=30).read()))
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
