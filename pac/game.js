(() => {
"use strict";
const TILE=22, COLS=28, ROWS=31, ORIGIN_X=0, ORIGIN_Y=0;
const canvas=document.getElementById("game"), ctx=canvas.getContext("2d");
canvas.width=COLS*TILE; canvas.height=ROWS*TILE;
const $=id=>document.getElementById(id);
const maps=[
[
"############################","#............##............#","#.####.#####.##.#####.####.#","#O####.#####.##.#####.####O#","#.####.#####.##.#####.####.#","#..........................#","#.####.##.########.##.####.#","#.####.##.########.##.####.#","#......##....##....##......#","######.##### ## #####.######","######.##### ## #####.######","######.##          ##.######","######.## ###--### ##.######","######.## # GGGG # ##.######","      .   #      #   .      ","######.## #      # ##.######","######.## ######## ##.######","######.##          ##.######","######.## ######## ##.######","######.## ######## ##.######","#............##............#","#.####.#####.##.#####.####.#","#.####.#####.##.#####.####.#","#O..##.......P........##..O#","###.##.##.########.##.##.###","###.##.##.########.##.##.###","#......##....##....##......#","#.##########.##.##########.#","#.##########.##.##########.#","#..........................#","############################"
],
[
"############################","#O...........##...........O#","#.##########.##.##########.#","#.#........#.##.#........#.#","#.#.######.#.##.#.######.#.#","#..........................#","#.####.#####.##.#####.####.#","#......#.....##.....#......#","######.#.###.##.###.#.######","######.#.#   ##   #.#.######","######.#.#   ##   #.#.######","######.#.##      ##.#.######","######.## ###--### ##.######","######.## # GGGG # ##.######","      .   #      #   .      ","######.## #      # ##.######","######.## ######## ##.######","######.##          ##.######","######.## ######## ##.######","######.## ######## ##.######","#............##............#","#.####.#####.##.#####.####.#","#...##.#.....P......#....#.#","#O#.##.#.##########.#....#O#","#.#....#.....##.....#....#.#","#.#.####.###.##.###.####.#.#","#........#...##...#........#","#.##########.##.##########.#","#.##########.##.##########.#","#..........................#","############################"
],
[
"############################","#............##............#","#.##########.##.##########.#","#O##......##.##.##......##O#","#.##.####.##.##.##.####.##.#","#....#................#....#","#.####.#####.##.#####.####.#","#......#.....##.....#......#","######.#.###.##.###.#.######","######.#.#        #.#.######","######.#.#        #.#.######","######.#.##      ##.#.######","######.## ###--### ##.######","######.## # GGGG # ##.######","      .   #      #   .      ","######.## #      # ##.######","######.## ######## ##.######","######.##          ##.######","######.## ######## ##.######","######.## ######## ##.######","#............##............#","#.####.#####.##.#####.####.#","#...##.......P........##...#","#O#.########.##.########.#O#","#.#.#........##........#.#.#","#.#.#.######.##.######.#.#.#","#.....#......##......#.....#","#.#####.############.#####.#","#.#####.############.#####.#","#..........................#","############################"
]];
const colors=["#ff2828","#ff82be","#00dcff","#ff9600"], fruitTypes=[["cereja",100,"#dc143c"],["morango",300,"#eb2d41"],["laranja",500,"#ff9100"],["maca",700,"#dc232d"],["limao",1000,"#aadc23"],["melancia",1500,"#28be55"]];
let level=0,score=0,lives=3,state="playing",walls=[],doors=[],dynamicDoors=[],dots=[],powerDots=[],turboDots=[],fruits=[],ghosts=[],player;
let dir={x:0,y:0},wanted={x:0,y:0},poweredUntil=0,turboUntil=0,fruitMilestones=[],dotsEaten=0,last=0,paused=false;
const now=()=>performance.now(), center=(c,r)=>({x:c*TILE+TILE/2,y:r*TILE+TILE/2});
function rectAt(c,r){return {x:c*TILE+2,y:r*TILE+2,w:TILE-4,h:TILE-4};}
function overlap(a,b){return a.x < b.x+b.w && a.x+a.w>b.x && a.y<b.y+b.h && a.y+a.h>b.y;}
function playerRect(){return {x:player.x-9,y:player.y-9,w:18,h:18};}
function buildLevel(){
  walls=[];doors=[];dynamicDoors=[];dots=[];powerDots=[];turboDots=[];fruits=[];ghosts=[];dotsEaten=0;
  let spawn=center(13,23), ghostSpawns=[];
  maps[level].forEach((row,r)=>[...row].forEach((ch,c)=>{
    const p=center(c,r), cell={x:c*TILE,y:r*TILE,w:TILE,h:TILE};
    if(ch==="#") walls.push(cell);
    else if(ch==="-") doors.push({x:c*TILE,y:r*TILE+7,w:TILE,h:8});
    else if(ch==="."){if(!((c===13&&r===5)||(c===13&&r===29)))dots.push(p);}
    else if(ch==="O")powerDots.push(p);
    else if(ch==="P")spawn=p;
    else if(ch==="G")ghostSpawns.push({c,r});
  }));
  player={x:spawn.x,y:spawn.y};
  const ds=[[13,5],[13,29]];
  dynamicDoors=ds.map(([c,r],i)=>({x:c*TILE,y:r*TILE,w:TILE,h:TILE,open:true,start:now()+i*3500}));
  const delays=[0,2500,5000,7500];
  ghosts=ghostSpawns.map((g,i)=>({x:center(g.c,g.r).x,y:center(g.c,g.r).y,spawn:center(g.c,g.r),color:colors[i%4],dir:{x:0,y:-1},turn:0,release:now()+delays[i%4],mode:"trapped"}));
  turboDots=[center(1,5),center(26,5)];
  fruitMilestones=[Math.max(1,Math.floor(dots.length*.30)),Math.max(2,Math.floor(dots.length*.70))];
  dir={x:0,y:0};wanted={x:0,y:0};
}
function resetPositions(){
  const p=maps[level].join("").indexOf("P"), c=p%COLS,r=Math.floor(p/COLS),sp=center(c,r);
  player={x:sp.x,y:sp.y};dir={x:0,y:0};wanted={x:0,y:0};
  ghosts.forEach(g=>{g.x=g.spawn.x;g.y=g.spawn.y;g.dir={x:0,y:-1};g.release=now()+1500;g.mode="trapped";});
}
function blocked(rect,t=now()){
  if(walls.some(w=>overlap(rect,w)))return true;
  if(dynamicDoors.some(d=>!d.open&&overlap(rect,d)))return true;
  return false;
}
function wrap(p){const w=COLS*TILE;if(p.x< -TILE/2)p.x+=w;else if(p.x>w+TILE/2)p.x-=w;}
function moveEntity(e,dx,dy){
  const next={x:e.x+dx,y:e.y+dy};wrap(next);
  const hitbox={x:next.x-9,y:next.y-9,w:18,h:18};
  if(!blocked(hitbox)) {e.x=next.x;e.y=next.y;return true;} return false;
}
function updateDoors(t){
  dynamicDoors.forEach(d=>{
    if(t<d.start){d.open=true;return;}
    const phase=(t-d.start)%7000;
    if(phase<4000)d.open=true;
    else {
      const occupied=overlap(playerRect(),d)||ghosts.some(g=>overlap({x:g.x-9,y:g.y-9,w:18,h:18},d));
      if(!occupied)d.open=false;
    }
  });
}
function ghostMove(g,t){
  const vulnerable=poweredUntil>t;
  if(g.mode==="trapped"){if(t>=g.release)g.mode="leaving";else return;}
  if(g.mode==="leaving"){
    const tx=13*TILE+TILE/2,ty=11*TILE+TILE/2;
    if(Math.abs(g.x-tx)>1)g.x+=Math.sign(tx-g.x)*2;
    else if(g.y>ty)g.y-=2;
    else {g.y=ty;g.mode="free";g.dir={x:Math.random()<.5?-1:1,y:0};g.turn=t;}
    return;
  }
  if(t-g.turn>250){
    let opts=[{x:0,y:-1},{x:0,y:1},{x:-1,y:0},{x:1,y:0}].filter(d=>{
      const test={x:g.x+d.x*6-9,y:g.y+d.y*6-9,w:18,h:18};
      return !blocked(test);
    });
    const reverse={x:-g.dir.x,y:-g.dir.y};let noBack=opts.filter(d=>d.x!==reverse.x||d.y!==reverse.y);
    if(noBack.length)opts=noBack;
    if(opts.length){
      if(vulnerable)opts.sort((a,b)=>distance(g.x+b.x*TILE,g.y+b.y*TILE,player.x,player.y)-distance(g.x+a.x*TILE,g.y+a.y*TILE,player.x,player.y));
      g.dir=opts[vulnerable?0:Math.floor(Math.random()*opts.length)];
    }
    g.turn=t;
  }
  moveEntity(g,g.dir.x*(vulnerable?1:2),g.dir.y*(vulnerable?1:2));
}
function distance(x,y,a,b){return Math.hypot(x-a,y-b);}
function eatItems(t){
  dots=dots.filter(d=>{if(distance(player.x,player.y,d.x,d.y)<10){score+=10;dotsEaten++;if(fruitMilestones.length&&dotsEaten>=fruitMilestones[0]){fruitMilestones.shift();if(dots.length){const p=dots[Math.floor(Math.random()*dots.length)],f=fruitTypes[Math.floor(Math.random()*fruitTypes.length)];fruits.push({x:p.x,y:p.y,name:f[0],value:f[1],color:f[2],expires:t+9000});}}return false;}return true;});
  turboDots=turboDots.filter(d=>{if(distance(player.x,player.y,d.x,d.y)<12){turboUntil=t+10000;return false;}return true;});
  fruits=fruits.filter(f=>{if(t>=f.expires)return false;if(distance(player.x,player.y,f.x,f.y)<13){score+=f.value;return false;}return true;});
  powerDots=powerDots.filter(d=>{if(distance(player.x,player.y,d.x,d.y)<12){score+=50;poweredUntil=t+8000;return false;}return true;});
}
function update(t,dt){
  updateDoors(t);
  const speed=turboUntil>t?3.2:2.0,step=speed*Math.min(dt/16.667,2);
  let turned=false;
  if(wanted.x||wanted.y){
    const col=Math.floor(player.x/TILE),row=Math.floor(player.y/TILE);
    const test={x:player.x,y:player.y};
    if(wanted.y){if(col>=0&&col<COLS)test.x=col*TILE+TILE/2;else return;}
    else test.y=row*TILE+TILE/2;
    test.x+=wanted.x*step;test.y+=wanted.y*step;
    const rect={x:test.x-9,y:test.y-9,w:18,h:18};wrap(test);
    if(!blocked(rect)){player.x=test.x;player.y=test.y;dir={...wanted};turned=true;}
  }
  if(!turned&&(dir.x||dir.y)){
    if(!moveEntity(player,dir.x*step,dir.y*step)){
      player.x=Math.floor(player.x/TILE)*TILE+TILE/2;
      player.y=Math.floor(player.y/TILE)*TILE+TILE/2;
    }
  }
  eatItems(t);
  for(const g of ghosts){
    ghostMove(g,t);
    if(overlap(playerRect(),{x:g.x-9,y:g.y-9,w:18,h:18})){
      if(poweredUntil>t){score+=200;g.x=g.spawn.x;g.y=g.spawn.y;g.mode="trapped";g.release=t+1500;}
      else {lives--;poweredUntil=0;if(lives<=0)state="gameover";else resetPositions();break;}
    }
  }
  if(!dots.length&&!powerDots.length)state=level<2?"leveldone":"win";
}
function drawPac(t){
  const angle=dir.x===1?0:dir.x===-1?Math.PI:dir.y===-1?-Math.PI/2:dir.y===1?Math.PI/2:0;
  const mouth=Math.abs(Math.sin(t*.015))*.65,r=10;
  ctx.fillStyle="#ffe600";ctx.beginPath();ctx.moveTo(player.x,player.y);ctx.arc(player.x,player.y,r,angle+mouth,angle-mouth+Math.PI*2);ctx.closePath();ctx.fill();
}
function drawGhost(g,t){
  const scared=poweredUntil>t, x=g.x,y=g.y,r=10;
  ctx.fillStyle=scared?"#1e50ff":g.color;ctx.beginPath();ctx.arc(x,y-2,r,Math.PI,0);ctx.lineTo(x+r,y+9);ctx.lineTo(x+r/2,y+6);ctx.lineTo(x,y+9);ctx.lineTo(x-r/2,y+6);ctx.lineTo(x-r,y+9);ctx.closePath();ctx.fill();
  if(!scared){ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(x-3,y-3,3,0,7);ctx.arc(x+3,y-3,3,0,7);ctx.fill();ctx.fillStyle="#192dbe";ctx.beginPath();ctx.arc(x-3+g.dir.x,y-3+g.dir.y,1.5,0,7);ctx.arc(x+3+g.dir.x,y-3+g.dir.y,1.5,0,7);ctx.fill();}
  else {ctx.fillStyle="#fff";ctx.fillRect(x-5,y-3,3,3);ctx.fillRect(x+2,y-3,3,3);}
}
function drawFruit(f){
  ctx.fillStyle=f.color;ctx.beginPath();ctx.arc(f.x,f.y,7,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle="#68c65b";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(f.x,f.y-6);ctx.lineTo(f.x+3,f.y-10);ctx.stroke();
  ctx.fillStyle="#fff";ctx.fillRect(f.x-3,f.y-3,2,2);
}
function overlay(title,subtitle,button){
  ctx.fillStyle="rgba(2,8,25,.88)";ctx.fillRect(25,canvas.height/2-85,canvas.width-50,170);
  ctx.strokeStyle="#00dcff";ctx.lineWidth=3;ctx.strokeRect(25,canvas.height/2-85,canvas.width-50,170);
  ctx.textAlign="center";ctx.fillStyle="#ffe600";ctx.font="bold 27px Arial";ctx.fillText(title,canvas.width/2,canvas.height/2-25);
  ctx.fillStyle="#fff";ctx.font="bold 17px Arial";ctx.fillText(subtitle,canvas.width/2,canvas.height/2+12);
  ctx.fillStyle="#42c875";ctx.fillRect(canvas.width/2-100,canvas.height/2+35,200,42);
  ctx.fillStyle="#fff";ctx.font="bold 16px Arial";ctx.fillText(button,canvas.width/2,canvas.height/2+62);
}
function render(t){
  ctx.fillStyle="#000";ctx.fillRect(0,0,canvas.width,canvas.height);
  walls.forEach(w=>{ctx.fillStyle="#192dbe";ctx.fillRect(w.x+1,w.y+1,w.w-2,w.h-2);ctx.strokeStyle="#3c64ff";ctx.strokeRect(w.x+1.5,w.y+1.5,w.w-3,w.h-3);});
  doors.forEach(d=>{ctx.fillStyle="#dcb4ff";ctx.fillRect(d.x,d.y,d.w,d.h);});
  dynamicDoors.forEach(d=>{ctx.strokeStyle=d.open?"#00dcff":"#fff";ctx.lineWidth=2;ctx.fillStyle=d.open?"#006478":"#00bedc";ctx.fillRect(d.x+2,d.y+2,d.w-4,d.h-4);ctx.strokeRect(d.x+2,d.y+2,d.w-4,d.h-4);});
  ctx.fillStyle="#fff";dots.forEach(d=>{ctx.beginPath();ctx.arc(d.x,d.y,2,0,7);ctx.fill();});
  powerDots.forEach(d=>{ctx.fillStyle="#ffc896";ctx.beginPath();ctx.arc(d.x,d.y,5+Math.sin(t*.01)*2,0,7);ctx.fill();});
  turboDots.forEach(d=>{ctx.fillStyle="#0096ff";ctx.beginPath();ctx.arc(d.x,d.y,6+Math.sin(t*.012)*2,0,7);ctx.fill();ctx.fillStyle="#a0e1ff";ctx.beginPath();ctx.arc(d.x,d.y,3,0,7);ctx.fill();});
  fruits.forEach(drawFruit);
  if(state==="playing"){drawPac(t);ghosts.forEach(g=>drawGhost(g,t));}
  $("score").textContent=score;$("level").textContent=`${level+1}/3`;$("lives").textContent=lives;
  $("power").textContent=poweredUntil>t?`PODER: ${Math.ceil((poweredUntil-t)/1000)}s`:"";
  $("turbo").textContent=turboUntil>t?`VELOCIDADE 2X: ${Math.ceil((turboUntil-t)/1000)}s`:"";
  if(state==="leveldone")overlay(`FASE ${level+1} CONCLUÍDA!`,`Pontuação total: ${score}`,"PRÓXIMA FASE");
  if(state==="win")overlay("VOCÊ VENCEU O JOGO!",`Pontuação final: ${score}`,"JOGAR NOVAMENTE");
  if(state==="gameover")overlay("GAME OVER",`Pontuação final: ${score}`,"TENTAR NOVAMENTE");
  if(paused)overlay("PAUSADO","Pressione P para continuar","PAUSADO");
}
function loop(t){
  const dt=last?Math.min(t-last,34):16.667;last=t;
  if(!paused&&state==="playing")update(t,dt);
  render(t);requestAnimationFrame(loop);
}
function restart(){level=0;score=0;lives=3;poweredUntil=0;turboUntil=0;state="playing";paused=false;buildLevel();}
function nextLevel(){if(level<2){level++;poweredUntil=0;turboUntil=0;state="playing";buildLevel();}else state="win";}
function setDirection(x,y){wanted={x,y};}
window.addEventListener("keydown",e=>{
  const k=e.key.toLowerCase(),dirs={arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]};
  if(dirs[k]){e.preventDefault();setDirection(...dirs[k]);}
  if(k==="p"&&state==="playing")paused=!paused;
  if((k===" "||k==="enter"||k==="c")&&state==="leveldone")nextLevel();
  if(k==="r"&&(state==="gameover"||state==="win"))restart();
});
canvas.addEventListener("click",()=>{
  if(state==="leveldone")nextLevel();else if(state==="gameover"||state==="win")restart();
});
let touchStart=null;
canvas.addEventListener("touchstart",e=>{const p=e.changedTouches[0];touchStart={x:p.clientX,y:p.clientY};},{passive:true});
canvas.addEventListener("touchend",e=>{
  if(!touchStart)return;const p=e.changedTouches[0],dx=p.clientX-touchStart.x,dy=p.clientY-touchStart.y;
  if(Math.max(Math.abs(dx),Math.abs(dy))>15){if(Math.abs(dx)>Math.abs(dy))setDirection(Math.sign(dx),0);else setDirection(0,Math.sign(dy));}touchStart=null;
},{passive:true});
buildLevel();requestAnimationFrame(loop);
})();