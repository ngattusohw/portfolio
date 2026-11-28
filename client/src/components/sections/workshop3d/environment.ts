import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** A furnished room, built in world space. Product assets live in objects.ts. */
export function buildWorkshopEnvironment(scene: THREE.Scene) {
  const group = new THREE.Group();
  group.name = "A room for curiosity";
  scene.add(group);
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  let disposed = false;
  const mat = (color: string, roughness = .8, metalness = 0) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    materials.add(m); return m;
  };
  const oak = mat("#e9b77b", .85);
  const walnut = mat("#be9468", .84);
  const darkWood = mat("#493324");
  const charcoal = mat("#252d29");
  const metal = mat("#777d74", .42, .7);
  const brass = mat("#ad8650", .37, .65);
  const cream = mat("#dad4bb");
  const ochre = mat("#bf842d");
  const rust = mat("#a55f3c");
  const olive = mat("#63704e");
  const black = mat("#101914", .88);
  const teal = mat("#426568");
  const paper = mat("#e7dcbf");
  const leafMats = [mat("#304c29"), mat("#4a6839"), mat("#6a7846"), mat("#869354")];
  leafMats.forEach(m => { m.side = THREE.DoubleSide; });
  const manager = new THREE.LoadingManager();
  const ready = new Promise<void>(resolve => { manager.onLoad = resolve; });
  const loader = new THREE.TextureLoader(manager);
  for (const [key, file] of [["map", "diff"], ["normalMap", "nor_gl"], ["roughnessMap", "rough"]] as const) {
    const t = loader.load(`/images/workshop/materials/worn-${file}.jpg`, () => { if (disposed) t.dispose(); });
    t.colorSpace = key === "map" ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1); t.anisotropy = 8;
    textures.add(t); oak[key] = t; walnut[key] = t; darkWood[key] = t;
  }
  oak.normalScale.set(.22, .22); walnut.normalScale.set(.2, .2); darkWood.normalScale.set(.18, .18);
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x=0,y=0,z=0, parent: THREE.Object3D=group) => {
    if ((m===oak || m===walnut || m===darkWood) && g.attributes.uv) {
      const pos=g.attributes.position, normal=g.attributes.normal, uv=g.attributes.uv;
      for(let i=0;i<pos.count;i++) {
        const nx=Math.abs(normal.getX(i)),ny=Math.abs(normal.getY(i));
        uv.setXY(i, nx>.7 ? (pos.getZ(i)+z)/2 : (pos.getX(i)+x)/3, ny>.7 ? (pos.getZ(i)+z)/2 : (pos.getY(i)+y)/2);
      }
    }
    const o = new THREE.Mesh(g,m); o.position.set(x,y,z); o.castShadow=true; o.receiveShadow=true; parent.add(o); return o;
  };
  const box = (w:number,h:number,d:number,m:THREE.Material,x=0,y=0,z=0,r=.015) =>
    mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/4,h/4,d/4)),m,x,y,z);
  const cylinder = (r1:number,r2:number,h:number,m:THREE.Material,x=0,y=0,z=0) => mesh(new THREE.CylinderGeometry(r1,r2,h,20),m,x,y,z);
  const tube = (points: number[][], radius:number, m:THREE.Material) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p as [number,number,number]))),24,radius,6,false),m);
  const ring = (r:number,t:number,m:THREE.Material,x:number,y:number,z:number) => mesh(new THREE.TorusGeometry(r,t,6,36),m,x,y,z);
  const canvasTexture = (w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void) => {
    const c=document.createElement("canvas"); c.width=w;c.height=h;
    const ctx=c.getContext("2d"); if(ctx)paint(ctx);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;textures.add(t);return t;
  };
  box(80,30,.24,mat("#293631"),0,7,-3.05);
  box(80,.12,80,mat("#494841"),0,-2.58,0);
  for(let i=-9;i<11;i++) box(1.25,.035,18,i%3===0?darkWood:walnut,i*1.27,-2.49,1,.003);
  box(19,.18,.14,darkWood,0,-2.35,-2.83);

  // The perforated wall, framed in solid timber. Holes are a repeating texture,
  // so this dense background still costs a single draw call.
  // Reuse the approved room artwork as environmental surface detail. These
  // two UV crops contain only tools and shelves, never a project or its UI.
  // Real geometry in front supplies depth, shadows and the camera parallax.
  function roomSurface(left:number,top:number,width:number,height:number) {
    const texture=loader.load("/images/workshop/nicks-workshop.webp", () => { if(disposed)texture.dispose(); });
    texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
    texture.repeat.set(width/1672,height/941);texture.offset.set(left/1672,1-(top+height)/941);textures.add(texture);
    const m=new THREE.MeshStandardMaterial({map:texture,color:"#ffffff",roughness:.94,emissive:"#ffffff",emissiveMap:texture,emissiveIntensity:.18});materials.add(m);return m;
  }
  const pegboard=roomSurface(680,145,790,195);
  box(13.5,3.35,.12,pegboard,0,1.82,-2.84);
  for(const y of [.14,3.52])box(13.8,.12,.21,walnut,0,y,-2.77);
  for(const x of [-6.8,6.8])box(.12,3.5,.21,walnut,x,1.82,-2.77);

  // Heavy butcher-block bench, cabinet drawers, open lower shelving.
  for(let i=0;i<7;i++)box(12.75,.25,.475, i%3===0?walnut:oak,0,-.14,-1.43+i*.48,.025);
  box(12.85,.4,.16,oak,0,-.38,1.72,.025);
  box(12.65,.30,.16,walnut,0,-.38,-1.7);
  for(const x of [-6.05,-1.65,3.5,6.05])for(const z of [-1.35,1.35])box(.2,2.14,.2,walnut,x,-1.4,z,.025);
  box(12.2,.13,2.75,darkWood,0,-2.12,0);
  for(let i=0;i<4;i++){
    box(2.2,.39,2.3,walnut,-4.45,-.68-i*.43,0);
    box(2.14,.36,.13,i%2?oak:walnut,-4.45,-.68-i*.43,1.22);
    box(.62,.035,.07,brass,-4.45,-.68-i*.43,1.32);
  }
  // Storage cases and practical under-bench clutter.
  for(const [x,w,h,color] of [[.0,1.4,.7,olive],[1.6,1.25,.9,teal],[4.4,1,.8,black],[5.5,.7,1.1,olive]] as const){
    box(w,h,1.15,color,x,-2.05+h/2,.18,.07);box(w+.035,.065,1.18,black,x,-2.05+h,.18);
    box(.35,.07,.04,metal,x,-2.05+h-.16,.78);box(.24,.09,.02,paper,x,-2.05+h*.45,.77);
  }
  // A woven, muted rug and a worn round workshop stool in the foreground.
  const rug=mat("#6a6550",1);
  rug.map=canvasTexture(512,256,c=>{c.fillStyle="#716c57";c.fillRect(0,0,512,256);for(let i=0;i<256;i+=3){c.strokeStyle=i%9?"#b8a78344":"#342f2866";c.beginPath();c.moveTo(0,i);c.lineTo(512,i);c.stroke();}for(const x of [12,24,488,500]){c.fillStyle="#353d32";c.fillRect(x,0,4,256);}});
  box(8,.025,4.5,rug,0,-2.45,3.7,.004);
  const stoolX=-1.9, stoolZ=2.7;
  cylinder(.58,.57,.17,oak,stoolX,-1.15,stoolZ);
  for(let i=0;i<4;i++){const a=i*Math.PI/2+.6;const x=Math.cos(a),z=Math.sin(a);tube([[stoolX+x*.32,-1.22,stoolZ+z*.32],[stoolX+x*.49,-2.45,stoolZ+z*.49]],.045,charcoal);}
  const stoolRing=ring(.42,.025,metal,stoolX,-1.98,stoolZ);stoolRing.rotation.x=Math.PI/2;

  // Two long shelves, a working pool of amber light underneath each.
  const glow=mat("#fff0c6",.3);glow.emissive.set("#ffcd87");glow.emissiveIntensity=3;
  for(const y of [3.65,5.65]){
    box(13.7,.15,.76,oak,0,y,-2.47,.025);
    box(13.3,.026,.06,glow,0,y-.09,-2.13,.005);
    for(const x of [-5.6,-2,2,5.6]){box(.05,.48,.05,charcoal,x,y-.3,-2.8);box(.05,.05,.58,charcoal,x,y-.51,-2.53);}
    const light=new THREE.PointLight("#ffd197",8,9,2);light.position.set(0,y-.18,-1.9);group.add(light);
    for(const x of [-4.5,4.5]){const l=new THREE.PointLight("#ffe0ad",5,6,2);l.position.set(x,y-.2,-2.05);group.add(l);}
  }
  // A densely dressed shelf from the original art sits behind physical timber
  // and trailing plants. The photograph-like detail remains as you approach.
  mesh(new THREE.PlaneGeometry(13.7,1.34),roomSurface(180,0,1365,130),0,4.42,-2.78);
  // A handful of tangible foreground tools break the plane of the wall.
  for(const [x,y] of [[-5.8,1.2],[4.9,1.45]])for(let i=0;i<3;i++)ring(.25+i*.03,.016,black,x,y,-2.5+i*.02);
  box(.12,1.25,.045,ochre,-6.25,2.0,-2.52);
  for(let i=0;i<16;i++)box(i%4?.035:.065,.008,.012,black,-6.25,1.48+i*.065,-2.49,.001);
  // Window recess with mullions and cool light to balance the golden timber.
  const glass=mat("#a0b2b0",.45);glass.emissive.set("#9aafad");glass.emissiveIntensity=.45;
  box(3.6,5.8,.20,darkWood,8.8,2,-2.85);
  box(3.36,5.56,.06,glass,8.8,2,-2.71);
  for(const x of [7.1,8.8,10.5])box(.12,5.7,.20,cream,x,2,-2.6);
  for(const y of [-.75,1.15,3.05,4.8])box(3.5,.10,.20,cream,8.8,y,-2.6);
  box(4,.14,.6,oak,8.8,-.85,-2.45);

  // Layered curved leaves, stems and trailing vines, rather than green spheres.
  const leafShape=new THREE.Shape();leafShape.moveTo(0,0);leafShape.bezierCurveTo(-.19,.14,-.2,.36,0,.58);leafShape.bezierCurveTo(.16,.36,.2,.15,0,0);
  const leafGeo=new THREE.ShapeGeometry(leafShape,7);
  const pos=leafGeo.attributes.position;for(let i=0;i<pos.count;i++)pos.setZ(i,Math.sin(pos.getY(i)*5)*.055);leafGeo.computeVertexNormals();
  function plant(x:number,y:number,z:number,scale:number,trailing=false){
    cylinder(.23*scale,.17*scale,.39*scale,rust,x,y+.195*scale,z);
    cylinder(.205*scale,.205*scale,.012, darkWood,x,y+.39*scale,z);
    ring(.22*scale,.025*scale,rust,x,y+.38*scale,z).rotation.x=Math.PI/2;
    for(let i=0;i<14;i++){
      const angle=i*2.399,reach=(.2+(i%4)*.08)*scale;
      const ex=x+Math.cos(angle)*reach,ez=z+Math.sin(angle)*reach;
      const ey=y+(.6+(i%5)*.12)*scale;
      tube([[x,y+.34*scale,z],[ex,y+.58*scale,ez],[ex,ey,ez]],.006*scale,leafMats[0]);
      const leaf=mesh(leafGeo.clone(),leafMats[i%4],ex,ey,ez);leaf.rotation.set(-.6,angle,Math.sin(angle)*.65);leaf.scale.setScalar(scale*(.75+(i%3)*.16));
    }
    if(trailing)for(let v=0;v<3;v++){
      const sx=x+(v-1)*.16;const zs=z+.22;
      tube([[sx,y+.5*scale,z],[sx+.1,y+.05,zs],[sx-.14,y-1.25*scale,zs+.12],[sx+.08,y-1.65*scale,zs+.10]],.009,leafMats[0]);
      for(let i=0;i<13;i++){
        const leaf=mesh(leafGeo.clone(),leafMats[(i+v)%4],sx+Math.sin(i*1.6)*.13,y+.1-i*.13*scale,zs+.10);
        leaf.rotation.set(.3+Math.sin(i)*.4,i*2.4,(i%2?1:-1)*.7);leaf.scale.setScalar((.45+(i%4)*.06)*scale);
      }
    }
  }
  plant(-6.1,5.74,-2.28,1.05,true);plant(-1.65,3.74,-2.35,.9,true);plant(5.6,3.74,-2.3,1.15,true);plant(1.6,5.74,-2.38,.8);plant(6.65,0,-.9,.9);
  // Anglepoise task lamp and pen cup on the left edge of the bench.
  cylinder(.3,.32,.07,brass,-5.7,.05,-.95);
  tube([[-5.7,.1,-.95],[-5.95,1.15,-.95],[-5.65,2.35,-.95],[-5.15,2.5,-.85]],.035,brass);
  cylinder(.11,.34,.32,olive,-5.15,2.36,-.85);
  cylinder(.29,.29,.02,glow,-5.15,2.19,-.85);
  const lamp=new THREE.PointLight("#ffcb87",5,4.5,2);lamp.position.set(-5.15,2.12,-.85);group.add(lamp);
  cylinder(.14,.12,.32,teal,1.2,.17,-1.15);
  for(let i=0;i<6;i++){const pen=cylinder(.012,.012,.55,i%2?ochre:walnut,1.12+i*.027,.4,-1.15);pen.rotation.z=(i-2)*.08;}

  // Batch static meshes by material. The richly furnished room remains ~30
  // draw calls instead of one per tool, drawer, book or leaf.
  group.updateMatrixWorld(true);
  const batches=new Map<THREE.Material,THREE.BufferGeometry[]>();
  const originals:THREE.Mesh[]=[];
  group.traverse(o=>{if(o instanceof THREE.Mesh && !Array.isArray(o.material)){
    const g=(o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);const key=o.material;
    const list=batches.get(key)||[];list.push(g);batches.set(key,list);originals.push(o);
  }});
  originals.forEach(o=>{o.removeFromParent();o.geometry.dispose();});leafGeo.dispose();
  for(const [m,list] of Array.from(batches)){const merged=mergeGeometries(list,false);list.forEach(g=>g.dispose());if(merged){const o=new THREE.Mesh(merged,m);o.castShadow=true;o.receiveShadow=true;group.add(o);}}
  const steamMap=canvasTexture(64,128,c=>{
    const gradient=c.createRadialGradient(32,64,0,32,64,40);
    gradient.addColorStop(0,"rgba(235,227,202,.22)");gradient.addColorStop(1,"rgba(235,227,202,0)");
    c.fillStyle=gradient;c.fillRect(0,0,64,128);
  });
  const steam=Array.from({length:4},()=>{
    const m=new THREE.SpriteMaterial({map:steamMap,transparent:true,depthWrite:false,opacity:.3});materials.add(m);
    const o=new THREE.Sprite(m);o.scale.set(.24,.55,1);group.add(o);return o;
  });
  return {
    group, ready,
    update(elapsed:number,motion:boolean){
      steam.forEach((o,i)=>{
        const phase=(elapsed*.20+i/4)%1;
        o.visible=motion;o.position.set(-2.45+Math.sin(phase*5+i)*.06,.4+phase*.8,-.22);
        o.material.opacity=Math.sin(phase*Math.PI)*.35;
      });
    },
    dispose(){disposed=true;scene.remove(group);group.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose();});materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());group.clear();},
  };
}
