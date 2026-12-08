import * as THREE from 'three';
import { pickRegion } from './feature-regions.ts';
import type { Region } from './feature-regions.ts';

type V3 = [number, number, number];
// What the app hands the 3D editor each time it changes.
export interface EditorConfig {
  regions: Region[];
  selected: string | null | undefined;
  enabled: boolean;
  pointMode?: boolean;
  intersection?: { positions: Float32Array; indices: Uint32Array } | null;
  section?: { axis: string; at: number; flip: boolean } | null;
  reset?: number;
  // Outline › Draw: the drawn side's points, the whole outline as drawn, the plate's top and the chosen point.
  outline?: { half: number[][]; ring: number[][]; z: number; sel: number } | null;
}
// What dragging the outline's points in 3D tells the app.
export interface OutlineEvents {
  select: (i: number) => void;
  move: (i: number, x: number, w: number, free: boolean) => void;
  add: (x: number, y: number) => number;
  done: (changed: boolean) => void;
}
export interface ViewportToolsOptions {
  scene: THREE.Scene;
  camera: THREE.Camera;
  renderer: THREE.WebGLRenderer;
  controls: { enabled: boolean };
  groups: Record<string, THREE.Object3D>;
  draw: () => void;
  onPick?: (id: string, shift: boolean) => void;
  onMove?: (id: string | null | undefined, dx: number, dy: number) => void;
  onMeasure?: (distance: number | null) => void;
  onOutline?: OutlineEvents;
}
// A handle being dragged: in which plane, from where, along which axis, and how far so far.
interface Drag { plane: THREE.Plane; start: THREE.Vector3; axis: number; id: string | null | undefined; delta: number }

export function installViewportTools({scene,camera,renderer,controls,groups,draw,onPick,onMove,onMeasure,onOutline}: ViewportToolsOptions) {
  const overlay=new THREE.Group();scene.add(overlay);
  const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
  let config: EditorConfig={regions:[],selected:null,enabled:false},handles: THREE.Mesh[]=[],down: number[] | null=null,drag: Drag | null=null,points: number[][]=[];
  // Outline points being dragged: which, in the plane of the plate's top, and whether it moved.
  let olHandles: THREE.Mesh[]=[],olDrag: { i: number; plane: THREE.Plane; moved: boolean } | null=null;
  const free=()=>{for(const c of [...overlay.children] as THREE.Mesh[]){overlay.remove(c);c.geometry?.dispose();if(Array.isArray(c.material))c.material.forEach(m=>m.dispose());else c.material?.dispose();}handles=[];olHandles=[];};
  const material=(color: number)=>new THREE.MeshBasicMaterial({color,depthTest:false,transparent:true,opacity:.9});
  function update(){
    free();
    const selected=config.enabled?config.regions.filter(r=>r.id===config.selected):[];
    for(const r of selected){
      const box=new THREE.Box3(new THREE.Vector3(...r.min as V3),new THREE.Vector3(...r.max as V3));
      const outline=new THREE.Box3Helper(box,0xffbb55);(outline.material as THREE.Material).depthTest=false;outline.renderOrder=20;overlay.add(outline);
    }
    const r=selected[0];
    if(r?.move&&!config.pointMode){
      const c=r.min.map((v,k)=>(v+r.max[k])/2);
      for(const axis of r.side?[0,1]:[0]){
        const at=[...c];at[axis]=r.max[axis]+5;
        const sphere=new THREE.Mesh(new THREE.SphereGeometry(1.5,12,8),material(0xffaa33));sphere.position.set(...at as V3);sphere.userData.axis=axis;sphere.renderOrder=21;overlay.add(sphere);handles.push(sphere);
        const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...c as V3),new THREE.Vector3(...at as V3)]),new THREE.LineBasicMaterial({color:0xffaa33,depthTest:false}));overlay.add(line);
      }
    }
    if(config.intersection){const m=config.intersection,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(m.positions,3));g.setIndex(new THREE.BufferAttribute(m.indices,1));overlay.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xff3355,depthTest:false,transparent:true,opacity:.8,side:THREE.DoubleSide})));}
    for(const p of points){const s=new THREE.Mesh(new THREE.SphereGeometry(.65,10,6),material(0x56e0df));s.position.set(...p as V3);overlay.add(s);}
    if(points.length===2)overlay.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p as V3))),new THREE.LineBasicMaterial({color:0x56e0df,depthTest:false})));
    // Outline › Draw: the outline on the plate's top, and a handle on each point, on both sides.
    const ol=config.enabled?config.outline:null;
    if(ol){
      const loop=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ol.ring.map(([x,y])=>new THREE.Vector3(x,y,ol.z+.05))),new THREE.LineBasicMaterial({color:0x6fb6ff,depthTest:false}));loop.renderOrder=22;overlay.add(loop);
      ol.half.forEach(([x,y],i)=>{
        const end=i===0||i===ol.half.length-1;
        for(const s of end||y<1e-6?[1]:[1,-1]){
          const m=new THREE.Mesh(new THREE.SphereGeometry(i===ol.sel?1.25:.95,14,10),material(i===ol.sel?0x6fb6ff:0xe8eef6));
          m.position.set(x,s*y,ol.z+.1);m.userData.pt=i;m.renderOrder=23;overlay.add(m);olHandles.push(m);
        }
      });
    }
    const section=config.section;
    renderer.clippingPlanes=section?.axis&&config.enabled?[new THREE.Plane(new THREE.Vector3(...[0,1,2].map(k=>k==='xyz'.indexOf(section.axis)?(section.flip?-1:1):0) as V3),(section.flip?1:-1)*section.at)]:[];
    draw();
  }
  const aim=(e: PointerEvent)=>{const b=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(pointer,camera);};
  const hit=()=>{
    const candidates=['chassis','pod',...(config.pointMode?['body','parts']:[])].filter(k=>groups[k].visible).flatMap(k=>groups[k].children);
    return ray.intersectObjects(candidates,true).find(h=>renderer.clippingPlanes.every(p=>p.distanceToPoint(h.point)>=0));
  };
  const canvas=renderer.domElement;
  canvas.addEventListener('pointerdown',e=>{
    if(!config.enabled||e.button!==0)return;
    down=[e.clientX,e.clientY];aim(e);
    const ol=config.outline;
    if(ol&&onOutline){
      const plane=new THREE.Plane(new THREE.Vector3(0,0,1),-(ol.z+.1));
      let i=-1;const oh=ray.intersectObjects(olHandles)[0];
      if(oh)i=oh.object.userData.pt;
      else{
        // A click near the outline's edge adds a point there.
        const b=canvas.getBoundingClientRect(),px=(v: number[])=>{const q=new THREE.Vector3(v[0],v[1],ol.z).project(camera);return [b.left+(q.x+1)*b.width/2,b.top+(1-q.y)*b.height/2];};
        const sc=ol.ring.map(px);let best=9;
        for(let k=0;k<sc.length;k++){const a=sc[k],c=sc[(k+1)%sc.length],dx=c[0]-a[0],dy=c[1]-a[1],l2=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((e.clientX-a[0])*dx+(e.clientY-a[1])*dy)/l2)),dd=Math.hypot(a[0]+dx*t-e.clientX,a[1]+dy*t-e.clientY);if(dd<best)best=dd;}
        const at=best<8?ray.ray.intersectPlane(plane,new THREE.Vector3()):null;
        if(at)i=onOutline.add(at.x,at.y);
      }
      if(i>=0){onOutline.select(i);olDrag={i,plane,moved:!oh};controls.enabled=false;canvas.setPointerCapture(e.pointerId);e.stopImmediatePropagation();e.preventDefault();return;}
    }
    const h=ray.intersectObjects(handles)[0];
    if(!h)return;
    const plane=new THREE.Plane(new THREE.Vector3(0,0,1),-h.object.position.z),start=ray.ray.intersectPlane(plane,new THREE.Vector3());
    if(!start)return;
    drag={plane,start,axis:h.object.userData.axis,id:config.selected,delta:0};controls.enabled=false;canvas.setPointerCapture(e.pointerId);e.stopImmediatePropagation();e.preventDefault();
  },true);
  canvas.addEventListener('pointermove',e=>{
    if(olDrag){aim(e);const p=ray.ray.intersectPlane(olDrag.plane,new THREE.Vector3());if(p){olDrag.moved=true;onOutline?.move(olDrag.i,p.x,Math.abs(p.y),e.altKey);}return;}
    if(!drag)return;aim(e);const p=ray.ray.intersectPlane(drag.plane,new THREE.Vector3());if(!p)return;
    drag.delta=Math.round((p.getComponent(drag.axis)-drag.start.getComponent(drag.axis))*10)/10;
    overlay.position.set(drag.axis===0?drag.delta:0,drag.axis===1?drag.delta:0,0);draw();
  });
  canvas.addEventListener('pointerup',e=>{
    if(olDrag){const moved=olDrag.moved;olDrag=null;down=null;controls.enabled=true;if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);onOutline?.done(moved);return;}
    if(drag){const saved=drag;drag=null;down=null;controls.enabled=true;overlay.position.set(0,0,0);if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);if(saved.delta)onMove?.(saved.id,saved.axis===0?saved.delta:0,saved.axis===1?saved.delta:0);update();return;}
    if(!config.enabled||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>4){down=null;return;}
    down=null;aim(e);const h=hit();if(!h)return;
    if(config.pointMode){if(points.length===2)points=[];points.push(h.point.toArray());onMeasure?.(points.length===2?points[0].reduce((n,v,k)=>n+(v-points[1][k])**2,0)**.5:null);update();return;}
    const part=groups.pod.children.includes(h.object)?'pod':'chassis',r=pickRegion(config.regions,h.point.toArray(),part);if(r)onPick?.(r.id,e.shiftKey);
  });
  canvas.addEventListener('pointercancel',()=>{if(olDrag){olDrag=null;onOutline?.done(true);}drag=null;down=null;controls.enabled=true;overlay.position.set(0,0,0);update();});
  return {
    set(next: EditorConfig){if(!next.pointMode||next.reset!==config.reset)points=[];config=next;update();},
    project(p: number[]){const v=new THREE.Vector3(...p as V3).project(camera),b=canvas.getBoundingClientRect();return {x:b.left+(v.x+1)*b.width/2,y:b.top+(1-v.y)*b.height/2};},
  };
}
