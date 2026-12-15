import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import os from 'node:os';
import {createWorldAPI} from './world-server.mjs';
const root=path.dirname(fileURLToPath(import.meta.url));
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.json':'application/json; charset=utf-8'};
const files=new Set(['index.html','styles.css','world.css','app.mjs','world.mjs','world-data.mjs','engine.mjs','data.mjs','icon.svg','assets/camp.png','assets/food.png','assets/town.png','assets/forest.png','assets/sprites.png','assets/interiors.png']);
for(const file of ['index.html','main.mjs','simulation.mjs','content.mjs','state.mjs','storage.mjs','terrain.mjs','movement.mjs','rules.mjs','companions.mjs','encounters.mjs','actors.mjs','interiors.mjs','scene.mjs','input.mjs','ui.mjs','styles.css'])files.add('adventure/'+file);
for(const file of ['vendor/three.module.js','vendor/three.core.js','assets/adventure/atlas.png','assets/adventure/food.png'])files.add(file);
const port=Number(process.env.PORT)||4187;
const worldAPI=createWorldAPI({statePath:path.join(root,'.world-state.json')});
const server=http.createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost');if(await worldAPI.handle(req,res,url))return;if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end('Method not allowed')};if(url.pathname==='/'){res.writeHead(302,{Location:'/adventure/'});return res.end()};if(url.pathname==='/adventure'){res.writeHead(302,{Location:'/adventure/'});return res.end()};const name=url.pathname==='/adventure/'?'adventure/index.html':decodeURIComponent(url.pathname).replace(/^\/+/, '');if(!files.has(name)){res.writeHead(404);return res.end('Not found')};const content=await readFile(path.join(root,name));res.writeHead(200,{'Content-Type':types[path.extname(name)]||'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:content)}catch{if(!res.headersSent)res.writeHead(400);res.end('Bad request')}});
server.on('error',e=>{console.error(e.code==='EADDRINUSE'?`Port ${port} is in use. Choose another PORT environment variable.`:e.message);worldAPI.close();process.exitCode=1;});
server.listen(port,'0.0.0.0',()=>{console.log(`Wandermeal ready: http://localhost:${port}`);for(const nets of Object.values(os.networkInterfaces()))for(const net of nets||[])if(net.family==='IPv4'&&!net.internal)console.log(`Same Wi-Fi phone: http://${net.address}:${port}`)});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{worldAPI.close();server.close(()=>process.exit(0));});



