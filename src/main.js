import * as THREE from 'three';
import './style.css';

const scene=new THREE.Scene(); scene.background=new THREE.Color(0x87ceeb); scene.fog=new THREE.Fog(0x87ceeb,18,55);
const camera=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.1,100); camera.position.set(0,4,7);
const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'}); renderer.setPixelRatio(Math.min(devicePixelRatio,1.5)); renderer.setSize(innerWidth,innerHeight); renderer.shadowMap.enabled=false; document.querySelector('#game').appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff,0x65734a,2)); const sun=new THREE.DirectionalLight(0xffffff,1.6);sun.position.set(-10,20,8);scene.add(sun);
const materials={};
function tex(base,spots){const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,16,16);for(let i=0;i<spots;i++){x.fillStyle=['#00000018','#ffffff20','#00000028'][i%3];x.fillRect(Math.random()*16|0,Math.random()*16|0,1+Math.random()*3|0,1+Math.random()*3|0)}const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestMipmapNearestFilter;return new THREE.MeshLambertMaterial({map:t})}
materials.grass=tex('#65a843',35);materials.dirt=tex('#80502d',30);materials.stone=tex('#858585',42);materials.wood=tex('#80502c',24);materials.leaves=tex('#347b35',45);materials.sand=tex('#d8c27a',25);
const cube=new THREE.BoxGeometry(1,1,1), blocks=new Map(), group=new THREE.Group();scene.add(group);
const key=(x,y,z)=>`${x},${y},${z}`;
function addBlock(x,y,z,type){const k=key(x,y,z);if(blocks.has(k))return;const m=new THREE.Mesh(cube,materials[type]||materials.dirt);m.position.set(x,y,z);m.userData={x,y,z,type};group.add(m);blocks.set(k,m)}
function removeBlock(m){const p=m.userData;group.remove(m);blocks.delete(key(p.x,p.y,p.z))}
function heightAt(x,z){return Math.floor(1.2*Math.sin(x*.22)+1.1*Math.cos(z*.2)+.5*Math.sin((x+z)*.15))}
for(let x=-16;x<=16;x++)for(let z=-16;z<=16;z++){let h=heightAt(x,z);for(let y=-3;y<=h;y++)addBlock(x,y,z,y===h?'grass':y>h-3?'dirt':'stone');if(Math.random()<.035&&h>0){for(let y=1;y<=3;y++)addBlock(x,h+y,z,'wood');for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=2;dy<=4;dy++)if(Math.abs(dx)+Math.abs(dz)+(dy===4?1:0)<5)addBlock(x+dx,h+dy,z+dz,'leaves')}}
const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshBasicMaterial({color:0x87ceeb}));ground.rotation.x=-Math.PI/2;ground.position.y=-4;scene.add(ground);
const ray=new THREE.Raycaster();let selected='dirt',yaw=0,pitch=0,move={x:0,y:0},velocity=0,onGround=false;
const player=new THREE.Group();player.position.set(0,4,5);scene.add(player);player.add(camera);camera.position.set(0,1.55,0);
function look(dx,dy){yaw-=dx*.004;pitch=Math.max(-1.45,Math.min(1.45,pitch-dy*.004));player.rotation.y=yaw;camera.rotation.x=pitch}
let touching=false,lastX=0,lastY=0;
renderer.domElement.addEventListener('pointerdown',e=>{if(e.clientX<innerWidth*.38&&e.clientY>innerHeight*.55)return;touching=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId)});
renderer.domElement.addEventListener('pointermove',e=>{if(touching){look(e.clientX-lastX,e.clientY-lastY);lastX=e.clientX;lastY=e.clientY}});
renderer.domElement.addEventListener('pointerup',()=>touching=false);
const joy=document.querySelector('#joy'),nub=document.querySelector('#nub');let joyId=null;
joy.addEventListener('pointerdown',e=>{joyId=e.pointerId;joy.setPointerCapture(joyId);joyMove(e)});
joy.addEventListener('pointermove',e=>{if(e.pointerId===joyId)joyMove(e)});
function joyMove(e){const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.min(36,Math.hypot(dx,dy)),a=Math.atan2(dy,dx);move.x=Math.cos(a)*len/36;move.y=-Math.sin(a)*len/36;nub.style.left=(34+Math.cos(a)*len-22)+'px';nub.style.top=(34+Math.sin(a)*len-22)+'px'}
function joyEnd(){joyId=null;move={x:0,y:0};nub.style.left='32px';nub.style.top='32px'}joy.addEventListener('pointerup',joyEnd);joy.addEventListener('pointercancel',joyEnd);
function target(){ray.setFromCamera(new THREE.Vector2(0,0),camera);return ray.intersectObjects(group.children,false).find(h=>h.distance<6)}
function breakBlock(){const h=target();if(h)removeBlock(h.object)}
function placeBlock(){const h=target();if(!h)return;const n=h.face.normal.clone().transformDirection(h.object.matrixWorld);const p=h.object.position.clone().add(n);if(p.distanceTo(player.position)<1.6)return;addBlock(Math.round(p.x),Math.round(p.y),Math.round(p.z),selected)}
document.querySelector('#break').onclick=breakBlock;document.querySelector('#place').onclick=placeBlock;document.querySelector('#jump').onclick=()=>{if(onGround)velocity=7};
const types=[['grass','🌿'],['dirt','🟫'],['stone','🪨'],['wood','🪵'],['leaves','🍃'],['sand','🟨']];const bar=document.querySelector('#hotbar');types.forEach(([t,em],i)=>{const d=document.createElement('div');d.className='slot'+(i===1?' active':'');d.textContent=em;d.onclick=()=>{selected=t;document.querySelectorAll('.slot').forEach(s=>s.classList.remove('active'));d.classList.add('active')};bar.appendChild(d)});
let last=performance.now();function loop(now){const dt=Math.min((now-last)/1000,.04);last=now;const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));const dir=forward.multiplyScalar(move.y).add(right.multiplyScalar(move.x));if(dir.length()>1)dir.normalize();player.position.addScaledVector(dir,5*dt);velocity-=18*dt;player.position.y+=velocity*dt;const below=heightAt(Math.round(player.position.x),Math.round(player.position.z))+1.5;if(player.position.y<=below){player.position.y=below;velocity=0;onGround=true}else onGround=false;player.position.x=THREE.MathUtils.clamp(player.position.x,-15,15);player.position.z=THREE.MathUtils.clamp(player.position.z,-15,15);renderer.render(scene,camera);requestAnimationFrame(loop)}requestAnimationFrame(loop);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
