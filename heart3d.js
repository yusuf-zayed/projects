// 3D beating left ventricle (normal vs. hypertrophic) and a heart-in-a-dish tissue on two posts.
(function(){
  if(!window.THREE)return;
  const T=THREE;
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches;

  function makeRenderer(host){
    let r;try{r=new T.WebGLRenderer({antialias:true,alpha:true})}catch(e){return null}
    if(!r.getContext())return null;
    r.setPixelRatio(Math.min(devicePixelRatio,2));r.outputEncoding=T.sRGBEncoding;
    r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.1;
    host.prepend(r.domElement);host.classList.add('live3d');return r;
  }
  function studio(renderer,scene,tint){
    const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');
    const gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#2a2c33');gr.addColorStop(.55,'#0d0e12');gr.addColorStop(1,'#050507');g.fillStyle=gr;g.fillRect(0,0,512,256);
    g.fillStyle='rgba(255,255,255,.9)';g.fillRect(190,24,130,46);g.fillStyle='rgba(255,255,255,.45)';g.fillRect(30,80,46,110);
    g.fillStyle=tint;g.fillRect(430,90,40,100);
    const tex=new T.CanvasTexture(c);tex.mapping=T.EquirectangularReflectionMapping;tex.encoding=T.sRGBEncoding;
    scene.environment=new T.PMREMGenerator(renderer).fromEquirectangular(tex).texture;
    const k=new T.DirectionalLight(0xfff4ee,1.6);k.position.set(-6,10,12);scene.add(k);
    const f=new T.DirectionalLight(0x8fb4ff,.5);f.position.set(10,-4,-6);scene.add(f);
    scene.add(new T.HemisphereLight(0xffffff,0x220a0a,.35));
  }
  function fit(host,renderer,cam){
    const go=()=>{const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h,false);renderer.domElement.style.width=w+'px';renderer.domElement.style.height=h+'px';cam.aspect=w/h;cam.updateProjectionMatrix()};
    const ro=new ResizeObserver(go);ro.observe(host);go();
  }
  function onScreen(el){const s={v:true};new IntersectionObserver(e=>{s.v=e[0].isIntersecting}).observe(el);return s}
  function dragRotate(host,obj,base){
    let d=null,spin=0;
    host.addEventListener('pointerdown',e=>{d=e.clientX;host.setPointerCapture(e.pointerId)});
    host.addEventListener('pointermove',e=>{if(d!==null){spin+=(e.clientX-d)*.01;d=e.clientX}});
    addEventListener('pointerup',()=>{d=null});
    return ()=>{if(d===null)spin*=.985;return spin};
  }
  // Fine striped texture for muscle surfaces.
  function muscleTex(base,line){
    const c=document.createElement('canvas');c.width=256;c.height=256;const g=c.getContext('2d');
    g.fillStyle=base;g.fillRect(0,0,256,256);
    for(let i=0;i<90;i++){g.strokeStyle=line;g.globalAlpha=.05+Math.random()*.12;g.lineWidth=1+Math.random()*2;
      const y=Math.random()*256;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(80,y+Math.random()*20-10,170,y+Math.random()*20-10,256,y+Math.random()*16-8);g.stroke()}
    const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.encoding=T.sRGBEncoding;return t;
  }

  /* ---------- Heart: left ventricle cut in half ---------- */
  const hh=document.getElementById('heart3d');
  if(hh){
    const R=makeRenderer(hh);
    if(R){
      const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.1,200);cam.position.set(0,-2.4,22);cam.lookAt(0,-3.6,0);
      studio(R,scene,'rgba(255,90,70,.5)');fit(hh,R,cam);
      const wallTex=muscleTex('#8e1424','#2a030b');wallTex.repeat.set(2,3);
      const cutTex=muscleTex('#a51d2e','#3e050c');cutTex.repeat.set(.18,.18);
      const outerM=new T.MeshPhysicalMaterial({map:wallTex,color:0xffffff,roughness:.62,clearcoat:.12,clearcoatRoughness:.5,sheen:.6,sheenColor:new T.Color(0x9a1020),envMapIntensity:.12,side:T.DoubleSide});
      const cutM=new T.MeshPhysicalMaterial({map:cutTex,color:0xffffff,roughness:.6,clearcoat:.2,side:T.DoubleSide});
      const N=40,SEG=72;
      const shapes={normal:{Ro:3.1,L:8.2,w:.95,sq:.45},hcm:{Ro:3.5,L:8.4,w:2.05,sq:.62}};
      function profile(m,c){
        // c: 0 relaxed, 1 fully squeezed
        const s=shapes[m],Ro=s.Ro*(1-.06*c),L=s.L*(1-.07*c),w=s.w*(1+s.sq*c);
        const Ri=Math.max(.25,Ro-w),Li=Math.max(1,L-w*1.25);
        const out=[],inn=[];
        for(let i=0;i<=N;i++){const a=i/N*Math.PI/2;out.push(new T.Vector2(Math.max(.001,Ro*Math.cos(a)*(1-.08*Math.sin(a*2))),-L*Math.sin(a)))}
        for(let i=N;i>=0;i--){const a=i/N*Math.PI/2;inn.push(new T.Vector2(Math.max(.001,Ri*Math.cos(a)*(1-.06*Math.sin(a*2))),-Li*Math.sin(a)))}
        return out.concat(inn,[out[0].clone()]);
      }
      function build(m,c){
        const pts=profile(m,c),grp=new T.Group();
        grp.add(new T.Mesh(new T.LatheGeometry(pts,SEG,Math.PI/2,Math.PI),outerM));
        const sh=new T.Shape(pts.map(p=>new T.Vector2(p.x,p.y)));
        const capA=new T.ShapeGeometry(sh,1);capA.rotateY(-Math.PI/2);
        const capB=new T.ShapeGeometry(sh,1);capB.rotateY(Math.PI/2);
        // Lathe phi range [π/2, 3π/2] puts both cut faces in the x–y plane facing the camera.
        capA.rotateY(Math.PI/2);capB.rotateY(Math.PI/2);
        grp.add(new T.Mesh(capA,cutM),new T.Mesh(capB,cutM));
        return grp;
      }
      // Precompute a beat cycle for both hearts.
      const FR=20,frames={normal:[],hcm:[]};
      for(const m of ['normal','hcm'])for(let i=0;i<FR;i++)frames[m].push(build(m,i/(FR-1)));
      const holder=new T.Group();holder.rotation.set(.22,0,0);holder.position.y=0;scene.add(holder);
      let mode='normal',cur=null;
      const spinFn=dragRotate(hh,holder);
      const btns=[...document.querySelectorAll('[data-heart]')],read=document.getElementById('heartRead');
      const txt={normal:'Normal wall: about 1 cm thick. The chamber fills and empties easily.',hcm:'Hypertrophic cardiomyopathy: 1.5 cm or more. Thick walls squeeze the chamber until there is little room for blood.'};
      btns.forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.heart;btns.forEach(x=>x.setAttribute('aria-pressed',x===b));if(read)read.textContent=txt[mode]}));
      const vis=onScreen(hh),clock=new T.Clock();
      function beat(tt){const p=(tt*1.15)%1;return p<.32?Math.sin(p/.32*Math.PI):0}
      function frame(){
        const tt=clock.getElapsedTime();
        if(vis.v){
          const c=still?0:beat(tt),idx=Math.round(c*(FR-1));
          const next=frames[mode][idx];if(cur!==next){if(cur)holder.remove(cur);holder.add(next);cur=next}
          holder.rotation.y=-1.05+(still?0:Math.sin(tt*.35)*.25)+spinFn();
          R.render(scene,cam);
        }
        if(!still)requestAnimationFrame(frame);
      }
      frame();
    }
  }

  /* ---------- Heart in a dish: tissue ring between two posts ---------- */
  const th=document.getElementById('tissue3d');
  if(th){
    const R=makeRenderer(th);
    if(R){
      const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,1,.1,200);cam.position.set(0,6.2,14.5);cam.lookAt(0,1.8,0);
      studio(R,scene,'rgba(120,170,255,.5)');fit(th,R,cam);
      const rig=new T.Group();scene.add(rig);
      // Clear PDMS well.
      const well=new T.Mesh(new T.CylinderGeometry(7,7,1.2,96,1,true),new T.MeshPhysicalMaterial({color:0xcfe6ff,roughness:.05,transmission:.9,thickness:.5,transparent:true,opacity:.1,side:T.DoubleSide}));
      well.position.y=-.2;rig.add(well);
      const floor=new T.Mesh(new T.CircleGeometry(7,96),new T.MeshPhysicalMaterial({color:0x07090d,roughness:.7,metalness:0,envMapIntensity:.15}));
      floor.rotation.x=-Math.PI/2;floor.position.y=-.7;rig.add(floor);
      const media=new T.Mesh(new T.CircleGeometry(6.9,96),new T.MeshPhysicalMaterial({color:0xff9a8a,roughness:.02,transparent:true,opacity:.04,clearcoat:1}));
      media.rotation.x=-Math.PI/2;media.position.y=2.6;rig.add(media);
      // Two flexible posts.
      const postM=new T.MeshPhysicalMaterial({color:0xe9eef5,roughness:.18,transmission:.6,thickness:1,clearcoat:1});
      const stiffM=new T.MeshPhysicalMaterial({color:0x9fb6d6,roughness:.25,clearcoat:1});
      const PX=3.4,PH=5.2;
      function post(sign){const g=new T.Group();const geo=new T.CylinderGeometry(.42,.55,PH,32,8);geo.translate(0,PH/2,0);
        const m=new T.Mesh(geo,postM);g.add(m);const cap=new T.Mesh(new T.SphereGeometry(.62,32,16),postM);cap.position.y=PH;cap.scale.y=.55;g.add(cap);
        g.position.set(sign*PX,-.7,0);rig.add(g);return {g,m,cap}}
      const L=post(-1),Rt=post(1);
      // Tissue: a pink band wrapped around both posts near the top.
      const tisM=new T.MeshPhysicalMaterial({map:muscleTex('#d2475a','#5c0b17'),color:0xffffff,roughness:.5,clearcoat:.4,sheen:1,sheenColor:new T.Color(0xffb0b0),transmission:.15,thickness:.8});
      let tissue=null;
      function ringCurve(dx){
        const pts=[],h=PH-1.2-.7,r=.85;
        const lx=-PX+dx,rx=PX-dx;
        for(let i=0;i<=40;i++){const a=-Math.PI/2+i/40*Math.PI;pts.push(new T.Vector3(rx+Math.cos(a)*r,h,Math.sin(a)*r))}
        for(let i=0;i<=40;i++){const a=Math.PI/2+i/40*Math.PI;pts.push(new T.Vector3(lx+Math.cos(a)*r,h,Math.sin(a)*r))}
        // pinch the middle slightly, like a real tissue strip
        return new T.CatmullRomCurve3(pts.map(p=>{const k=1-Math.min(1,Math.abs(p.x)/(rx));p.z*=1-.35*k*(1-Math.abs(p.z)/r);return p}),true);
      }
      let mode='soft';
      const btns=[...document.querySelectorAll('[data-post]')],read=document.getElementById('postRead');
      const txt={soft:'Soft posts, like a normal heart. The tissue bends them easily as it beats.',stiff:'Stiff posts, like high blood pressure. The tissue pulls just as hard but barely moves them, so it works against a heavier load.'};
      btns.forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.post;btns.forEach(x=>x.setAttribute('aria-pressed',x===b));[L,Rt].forEach(p=>{p.m.material=p.cap.material=mode==='stiff'?stiffM:postM});if(read)read.textContent=txt[mode]}));
      const spinFn=dragRotate(th,rig);const vis=onScreen(th),clock=new T.Clock();let last=-1;
      function beat(tt){const p=(tt*1.0)%1;return p<.35?Math.sin(p/.35*Math.PI):0}
      function frame(){
        const tt=clock.getElapsedTime();
        if(vis.v){
          const c=still?0:beat(tt),bend=(mode==='stiff'?.05:.2)*c;
          L.g.rotation.z=-bend;Rt.g.rotation.z=bend;
          const dx=Math.sin(bend)*(PH-1.9);
          const key=Math.round(dx*400);
          if(key!==last){last=key;if(tissue){rig.remove(tissue);tissue.geometry.dispose()}
            tissue=new T.Mesh(new T.TubeGeometry(ringCurve(dx),160,.34+.06*c,20,true),tisM);tissue.scale.y=1.6;tissue.position.y=-(PH-1.9)*.6;rig.add(tissue)}
          tisM.emissive=new T.Color(0x6a0010);tisM.emissiveIntensity=c*.6;
          rig.rotation.y=(still?.35:.35+Math.sin(tt*.25)*.35)+spinFn();
          R.render(scene,cam);
        }
        if(!still)requestAnimationFrame(frame);
      }
      frame();
    }
  }
})();
