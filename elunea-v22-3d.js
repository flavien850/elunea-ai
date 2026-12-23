import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OBJLoader} from 'three/addons/loaders/OBJLoader.js';
import {STLLoader} from 'three/addons/loaders/STLLoader.js';
import {PLYLoader} from 'three/addons/loaders/PLYLoader.js';
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js';
import {ThreeMFLoader} from 'three/addons/loaders/3MFLoader.js';

const viewers=new WeakMap();
function disposeTree(root){
  if(!root)return;
  root.traverse?.(node=>{
    if(node.geometry)node.geometry.dispose();
    const mats=Array.isArray(node.material)?node.material:[node.material];
    for(const material of mats){if(!material)continue;for(const value of Object.values(material))if(value?.isTexture)value.dispose();material.dispose?.();}
  });
}
function makeMaterial(){
  return new THREE.MeshStandardMaterial({color:0x9ca9d5,metalness:.18,roughness:.62,side:THREE.DoubleSide});
}
function fitObject(object,camera,controls){
  const box=new THREE.Box3().setFromObject(object);
  if(box.isEmpty())throw new Error('Le fichier ne contient aucune géométrie visible.');
  const center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
  object.position.sub(center);
  const max=Math.max(size.x,size.y,size.z)||1;
  const distance=max*2.35;
  camera.position.set(distance,distance*.75,distance);
  camera.near=Math.max(.001,distance/1000);camera.far=distance*100;camera.updateProjectionMatrix();
  controls.target.set(0,0,0);controls.update();
}
function disposeViewerState(container,state){
  if(!state)return;
  if(state.frame)cancelAnimationFrame(state.frame);
  state.frame=0;
  state.resizeObserver?.disconnect();
  state.intersectionObserver?.disconnect();
  if(state.visibilityChange)document.removeEventListener('visibilitychange',state.visibilityChange);
  if(state.fallbackClick)document.removeEventListener('click',state.fallbackClick,true);
  state.controls?.dispose();
  disposeTree(state.scene);
  state.renderer?.dispose();
  state.renderer?.domElement?.remove();
  state.scene?.clear();
  state.disposed=true;
  if(container&&viewers.get(container)===state)viewers.delete(container);
}
function updateRenderLoop(container,state){
  if(state.disposed)return;
  const visible=container.isConnected&&
    (state.intersectionObserver?state.visible:!!container.getClientRects().length)&&
    document.visibilityState!=='hidden';
  if(!visible){
    if(state.frame)cancelAnimationFrame(state.frame);
    state.frame=0;
    if(!container.isConnected)disposeViewerState(container,state);
    return;
  }
  if(state.frame)return;
  const render=()=>{
    state.frame=0;
    if(state.disposed)return;
    if(!container.isConnected){disposeViewerState(container,state);return;}
    const stillVisible=(state.intersectionObserver?state.visible:!!container.getClientRects().length)&&document.visibilityState!=='hidden';
    if(!stillVisible)return;
    state.controls.update();
    state.renderer.render(state.scene,state.camera);
    state.frame=requestAnimationFrame(render);
  };
  state.frame=requestAnimationFrame(render);
}
function createViewer(container){
  const previous=viewers.get(container);
  if(previous)disposeViewerState(container,previous);
  container.replaceChildren();
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x11182a);
  scene.add(new THREE.HemisphereLight(0xdce6ff,0x35405d,2.1));
  const key=new THREE.DirectionalLight(0xffffff,3.0);key.position.set(4,7,5);scene.add(key);
  const fill=new THREE.DirectionalLight(0x91a9ff,1.3);fill.position.set(-5,2,-4);scene.add(fill);
  const camera=new THREE.PerspectiveCamera(42,1,.01,10000);camera.position.set(4,3,4);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  renderer.setSize(Math.max(container.clientWidth,1),Math.max(container.clientHeight,1));
  container.append(renderer.domElement);
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.075;
  controls.minDistance=.01;controls.maxDistance=10000;
  const grid=new THREE.GridHelper(10,20,0x536185,0x28334d);grid.position.y=-.01;scene.add(grid);
  const stateObj={scene,camera,renderer,controls,grid,object:null,frame:0,resizeObserver:null,intersectionObserver:null,visibilityChange:null,fallbackClick:null,visible:false,disposed:false};
  const resize=()=>{
    if(!container.isConnected){disposeViewerState(container,stateObj);return;}
    const width=Math.max(1,container.clientWidth),height=Math.max(1,container.clientHeight);
    camera.aspect=width/height;camera.updateProjectionMatrix();renderer.setSize(width,height);
  };
  if(typeof ResizeObserver!=='undefined'){
    stateObj.resizeObserver=new ResizeObserver(resize);
    stateObj.resizeObserver.observe(container);
  }
  if(typeof IntersectionObserver!=='undefined'){
    stateObj.intersectionObserver=new IntersectionObserver(entries=>{
      const entry=entries[entries.length-1];
      if(!container.isConnected){disposeViewerState(container,stateObj);return;}
      stateObj.visible=!!(entry&&entry.isIntersecting&&entry.intersectionRatio>0);
      if(stateObj.visible)resize();
      updateRenderLoop(container,stateObj);
    },{threshold:0.01});
    stateObj.intersectionObserver.observe(container);
  }else{
    stateObj.visible=!!container.getClientRects().length;
    stateObj.fallbackClick=()=>updateRenderLoop(container,stateObj);
    document.addEventListener('click',stateObj.fallbackClick,true);
  }
  stateObj.visibilityChange=()=>updateRenderLoop(container,stateObj);
  document.addEventListener('visibilitychange',stateObj.visibilityChange);
  viewers.set(container,stateObj);
  updateRenderLoop(container,stateObj);
  return stateObj;
}
function centerGeometry(geometry){
  geometry.computeVertexNormals?.();
  const mesh=new THREE.Mesh(geometry,makeMaterial());mesh.castShadow=true;mesh.receiveShadow=true;return mesh;
}
async function parseFile(file){
  const name=String(file.name||'model.glb'),ext=name.split('.').pop().toLowerCase();
  const buffer=await file.arrayBuffer();let object;
  if(ext==='obj'){
    object=new OBJLoader().parse(new TextDecoder().decode(buffer));
    object.traverse(node=>{if(node.isMesh){node.material=makeMaterial();node.geometry.computeVertexNormals();}});
  }else if(ext==='stl'){
    object=centerGeometry(new STLLoader().parse(buffer));
  }else if(ext==='ply'){
    const geometry=new PLYLoader().parse(buffer);geometry.computeVertexNormals();
    const material=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:!!geometry.getAttribute('color'),metalness:.12,roughness:.68,side:THREE.DoubleSide});
    object=new THREE.Mesh(geometry,material);
  }else if(ext==='fbx'){
    object=new FBXLoader().parse(buffer,'');
    object.traverse(node=>{if(node.isMesh){if(!node.material)node.material=makeMaterial();node.geometry.computeVertexNormals?.();}});
  }else if(ext==='3mf'){
    object=new ThreeMFLoader().parse(buffer);
  }else if(ext==='glb'||ext==='gltf'){
    const loader=new GLTFLoader();
    const gltf=await new Promise((resolve,reject)=>loader.parse(buffer,'',resolve,reject));
    object=gltf.scene;
  }else{
    throw new Error('Format 3D non pris en charge dans ce visualiseur. Convertis ce fichier en GLB, OBJ, STL, PLY, FBX ou 3MF.');
  }
  return object;
}
async function loadFile(file,container){
  if(!container)throw new Error('Conteneur du visualiseur manquant.');
  const state=createViewer(container);container.dataset.modelName=file.name||'Modèle 3D';
  const notice=document.createElement('div');notice.className='v22-3d-loading';notice.textContent='Chargement et préparation du maillage…';container.append(notice);
  try{
    const object=await parseFile(file);if(state.disposed||!container.isConnected)throw new Error('Aperçu fermé pendant le chargement.');state.object=object;state.scene.add(object);fitObject(object,state.camera,state.controls);
    notice.remove();return {name:file.name};
  }catch(error){notice.textContent='Impossible de visualiser ce modèle : '+error.message;throw error;}
}
async function loadUrl(url,name,container){
  const response=await fetch(url);if(!response.ok)throw new Error('Téléchargement du modèle impossible (HTTP '+response.status+').');
  const blob=await response.blob();const file=new File([blob],name||'modele.glb',{type:blob.type||'application/octet-stream'});return loadFile(file,container);
}
function clear(container){
  const state=viewers.get(container);if(!state)return;
  disposeViewerState(container,state);container.replaceChildren();
}
window.EluneaV22Viewer={loadFile,loadUrl,clear};
