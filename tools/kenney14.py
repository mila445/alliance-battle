import urllib.request as http, html, re, zipfile, io, pathlib
for pack in ['interface-sounds','ui-audio','impact-sounds','sci-fi-sounds','digital-audio']:
 try:
  doc=http.urlopen('https://kenney.nl/assets/'+pack,timeout=20).read().decode()
  if pack=='interface-sounds': print([l.strip()[:400] for l in doc.splitlines() if 'download' in l.lower() or '.zip' in l][:16])
  links=re.findall(r'https://(?:www\.)?kenney\.nl/[^"\'<> ]+?\.zip',doc)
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
