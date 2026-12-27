import sys;sys.path.insert(0,'/tmp')
from gs import dev
import os
at='E.CONFIG.xmas.at=Date.UTC(2026,11,20);' if len(sys.argv)>1 else ''
print(dev(at+"let n=0;for(const o of objects.values())try{const q=o.ctx.storage.sql,r=q.exec(\"SELECT value FROM settings WHERE key='wheel'\").toArray()[0],w=JSON.parse(r?.value||'{}');w.snow=true;q.exec(\"INSERT OR REPLACE INTO settings VALUES('wheel',?)\",JSON.stringify(w));n++}catch{};s.snow=true;return n"))
