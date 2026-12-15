import test from 'node:test';
import assert from 'node:assert/strict';
import {walkingPath} from '../world.mjs';
import {MAPS,collides,distance} from '../world-data.mjs';
test('all town entrances can be reached around buildings from the square',()=>{
 for(const portal of MAPS.town.portals){const path=walkingPath('town',MAPS.town.spawn,portal);assert.ok(path.length,portal.id);assert.ok(path.every(p=>!collides('town',p.x,p.y)),portal.id);assert.ok(distance(path.at(-1),portal)<30,portal.id);}
});
test('interior services are reachable and return doors remain accessible',()=>{
 for(const scene of ['guild','market','inn','smith']){const map=MAPS[scene],path=walkingPath(scene,map.spawn,map.service);assert.ok(path.length,scene);assert.ok(distance(path.at(-1),map.service)<30,scene);assert.ok(path.every(p=>!collides(scene,p.x,p.y)));}
});
