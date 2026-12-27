// Ночь на базе: пятна света у построек, у саней Санты и вспышки салюта.
import {scene,updaters} from './core.js';
import {BUILDINGS as sites} from './labels.js';
import {nightfall,LAMP,WARM} from './winter-night.js';
import {flashes} from './fireworks.js';
import {lanterns} from './winter-town.js';
import {giftLight} from './winter-gift.js';
import {planeLight} from './winter-plane.js';
const night=nightfall(scene);let santa=null;
updaters.push(t=>{
 night.begin();
 for(const b of sites)if(b.holder?.visible){const big=b.key==='hq';let id=0;for(const c of b.key)id=id*31+c.charCodeAt(0)|0;night.house(b.x,big?2.2:1.1,b.z,big?11.5:6.4,id%997)}
 if(!santa?.parent)santa=scene.getObjectByName('santa');
 if(santa?.visible)night.spot(santa.position.x,1.4,santa.position.z,5.5,LAMP,.9*night.level);
 giftLight(night);scene.userData.statueLight?.(night,WARM);planeLight(night);lanterns(night);
 for(const f of flashes(t))night.spot(f.x,f.y,f.z,f.r,f.c,f.k*(.25+.75*night.level));
 night.end();
});
