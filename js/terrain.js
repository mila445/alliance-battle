// Ставит на площадку базы текстуру потрескавшейся земли.
import { pad } from './core.js';
import { crackedSoilTexture } from './soil.js';

const soil = crackedSoilTexture(512, 14);
soil.repeat.set(8, 8);   // плитка трещины примерно 0.45 метра
pad.material.color.set(0xffffff);
pad.material.map = soil;
pad.material.bumpMap = soil;
pad.material.bumpScale = 0.25;
pad.material.needsUpdate = true;
