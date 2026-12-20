import fs from 'node:fs';
import {vault} from './storage.mjs';
fs.appendFileSync('wrangler.toml','\n[[kv_namespaces]]\nbinding = "SNAPSHOTS"\nid = "'+await vault()+'"\n');
