const farDepth=-12,cameraZ=1.24,lens=70.8,eye=2.19,metreWidth=2.5;
const roadHalf=z=>lens/Math.max(.055,cameraZ-z),worldScale=z=>roadHalf(z)/149;
// z grows towards the camera. All moving objects and the road sample the
// same world coordinate, including on an incline or across a sector boundary.
const depthAtY=y=>cameraZ-lens*eye/Math.max(.001,y-horizon);
function elevation(q){
 return .55*Math.sin(2.46*q)+.16*Math.sin(5.42*q+.4)+.036*Math.sin(11*q)
}
function grade(q){return (elevation(q+.02)-elevation(q-.02))/.04}
// Each entry gives the straight length, transition length and exit slope
// (road half-widths per unit of longitudinal travel). The road is fixed in
// the world. The camera follows its tangent at the runner's station.
function buildCourse(){
 const sections=[];
 let station=0,x=0,slope=0;
 for(const [straight,turn,exit] of [
   [1.05,1.75,.28],[2.60,1.90,0],[1.50,1.85,-.26],[3.10,1.50,0]
 ]){
   const start=station+straight,end=start+turn;
   sections.push({station,start,end,x,slope,turn,change:exit-slope});
   x+=slope*straight+(slope+exit)*turn/2;
   station=end;slope=exit
 }
 return {sections,length:station,offset:x}
}
const course=buildCourse();
function roadAxis(q){
 const lap=Math.floor(q/course.length),p=Math.min(course.length,q-lap*course.length);
 for(const part of course.sections){
   if(p>part.end)continue;
   const t=Math.max(0,(p-part.start)/part.turn);
   // Integrate the smoothed heading, so both position and direction
   // are continuous where the curve meets each straight.
   const turnX=part.change*part.turn*t*t*t*(1-.5*t);
   return {
     x:lap*course.offset+part.x+part.slope*(p-part.station)+turnX,
     slope:part.slope+part.change*t*t*(3-2*t)
   }
 }
}
let viewStation,viewAxis;
function roadView(){
 if(viewStation!==s.distance){
   viewStation=s.distance;viewAxis=roadAxis(viewStation);
   viewAxis.height=elevation(viewStation)
 }
 return viewAxis
}
function roadProfile(z,k){
 const view=roadView(),d=restDepth-z,q=s.distance+d;
 const offset=roadAxis(q).x-view.x-d*view.slope;
 // Compress vertical relief in the distance to keep the shoulders stable.
 const rise=(elevation(q)-view.height)/(1.45+1.8*d*d);
 return [200+k*offset,horizon+k*(eye-rise/metreWidth)]
}
function project(x,z,metres=0){
 const k=roadHalf(z),[cx,cy]=roadProfile(z,k);
 return [cx+x*k,cy-metres*k/metreWidth]
}
function strip(x,a,b,width,color){
 const n=Math.max(1,Math.ceil(Math.abs(b-a)*14)),points=[];
 for(let i=0;i<=n;i++)points.push(project(x-width,a+(b-a)*i/n));
 for(let i=n;i>=0;i--)points.push(project(x+width,a+(b-a)*i/n));
 poly(points,color)
}
function groundMarks(spacing,draw){for(let i=Math.ceil((farDepth-s.distance)/spacing);i*spacing+s.distance<1.14;i++)draw(i,i*spacing+s.distance)}
const raster=document.createElement('canvas'),rw=400,rh=542;raster.width=rw;raster.height=rh;
const rg=raster.getContext('2d'),pixels=rg.createImageData(rw,rh),rows=[];
function prepareRoad(){
 if(!art.pavement.naturalWidth)return;const levels=new Map();
 function mip(w,h){let key=w+','+h;if(levels.has(key))return levels.get(key);let c=document.createElement('canvas');c.width=w;c.height=h;let ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(art.pavement,0,0,w,h);let data=ctx.getImageData(0,0,w,h).data;levels.set(key,data);return data}
 const level=n=>clamp(Math.round(Math.log2(Math.max(1,n))),0,8);
 for(let j=0;j<rh+36;j++){
 const y=horizon+(j+.5)*(H-horizon)/rh,z=depthAtY(y),k=roadHalf(z);
 const w=1024>>level(1024/(8*k)),h=1024>>level(1024*Math.abs(depthAtY(y+(H-horizon)/rh)-z)/.92);
 rows.push({src:mip(w,h),w,h,z,k})
 }
}
function drawGround(){
 if(!rows.length)prepareRoad();if(!rows.length)return;
 // Invert the projected scan lines in one pass. Interpolate depth for
 // continuous texture motion. Pick a mip level, then sample the exact
 // centre and width of this cross-section, without rounding to a row.
 const out=pixels.data;
 let i=0,lo=roadProfile(rows[0].z,rows[0].k),hi=roadProfile(rows[1].z,rows[1].k);
 for(let j=0;j<rh;j++){
   const y=horizon+(j+.5)*(H-horizon)/rh;
   while(hi[1]<y&&i<rows.length-2){
     i++;lo=hi;hi=roadProfile(rows[i+1].z,rows[i+1].k)
   }
   const t=clamp((y-lo[1])/Math.max(.01,hi[1]-lo[1]),0,1);
   const z=rows[i].z+(rows[i+1].z-rows[i].z)*t;
   const cx=lo[0]+(hi[0]-lo[0])*t;
   const {src,w,h}=rows[i+(t>.5?1:0)];
   const scale=roadHalf(z),step=w*32/scale;
   let u=w*128+(.5-cx)*step;
   let v=(z-s.distance)/.92;v=(v-Math.floor(v))*h;
   const row=Math.floor(v),a=row*w*4,b=((row+1)%h)*w*4,fy=(v-row)*256|0;
   const alpha=255*smoothUnit((y-horizon-1)/24);
   const light=256+Math.round(12*grade(s.distance+restDepth-z)*clamp((y-horizon-8)/95,0,1));
   for(let x=0,ptr=j*rw*4;x<rw;x++,ptr+=4,u+=step){
     // Mirror only dirt beyond the shoulder. Keep the centre line
     // and both pavement edges locked to the same coordinates as actors.
     let uv=u|0;
     if(uv<0||uv>=(w-1)*256){
       const edge=Math.abs((x+.5-cx)/scale);
       const folded=2.2+Math.abs((edge-3.9)%3.4-1.7);
       uv=(4+Math.sign(x+.5-cx)*folded)*w*32|0;
       uv=clamp(uv,0,(w-1)*256-1)
     }
     const offset=(uv>>8)*4,p=a+offset,q=b+offset,f=uv&255;
     for(let c=0;c<3;c++){
       const top=(src[p+c]<<8)+(src[p+c+4]-src[p+c])*f;
       const bottom=(src[q+c]<<8)+(src[q+c+4]-src[q+c])*f;
       out[ptr+c]=((((top<<8)+(bottom-top)*fy)>>>8)*light)>>>16
     }
     out[ptr+3]=alpha
   }
 }
 rg.putImageData(pixels,0,0);g.drawImage(raster,0,horizon,W,H-horizon)
}
function drawShoulders(){
 // Short stretches of guardrail make the outside of a curve readable.
 groundMarks(.14,(i,z)=>{
   if(z< -1.75||z>1.03)return;
   const side=Math.sin(Math.floor(i/13)*71)<0?-1:1;
   if(s.sky!=='bridge'&&Math.abs(i%13)>8)return;
   for(const sign of (s.sky==='bridge'?[-1,1]:[side])){
     const x=sign*1.10,k=worldScale(z);
     const [a,b]=project(x,z,.54),[c,d]=project(x,z);
     poly([[c,d],[c+sign*k*12,d+k],[a+sign*10*k,d-k],[c,d-2*k]],'#30282155');
     rect(a-1.6*k,b,3.2*k,d-b,'#4c4238');
     for(const [h,h2,col] of [[.33,.52,'#534537'],[.46,.56,'#b99c6b'],[.52,.56,'#ead2a0']]){
       poly([project(x,z,h),project(x,z-.14,h),project(x,z-.14,h2),project(x,z,h2)],col)
     }
     if(i%2===0)rect(a-2.2*k,b,4.4*k,3.5*k,'#ffb355')
   }
 })
}

// Pavement joints and patched cracks are permanent landmarks. The index is
// the same when first visible in the distance and as they pass the camera.
function drawPavementWear(){
 g.save();g.lineJoin='round';
 groundMarks(.32,(i,z)=>{
   if(z<-.57||z>1.08)return;
   const seed=i*83.42,side=i%2?-1:1;
   z+=.053*Math.sin(seed);
   const k=worldScale(z),strength=smoothUnit((z+.55)/.85);
   const length=.33+.22*Math.cos(seed*2);
   const path=[];
   for(let j=0;j<=9;j++){
     const x=side*(1.015-length*j/9);
     const depth=z+.0026*j*Math.sin(seed)+.0045*Math.sin(seed+j*5.1)+.0017*Math.cos(j*11);
     path.push(project(x,depth))
   }
   if(i%3===0){
     const x=side*.59;
     const pts=[[x-.135,z-.022],[x+.16,z-.018],[x+.144,z+.036],[x-.15,z+.033]];
     g.globalAlpha=strength*.19;
     poly(pts.map(([px,pz])=>project(px,pz)),'#171713')
   }
   g.beginPath();
   for(const [x,y] of path)g.lineTo(x,y);
   g.globalAlpha=strength*.36;g.strokeStyle='#201c17';g.lineWidth=k*1.35;g.stroke();
   g.globalAlpha=strength*.18;g.lineWidth=k*3.4;g.stroke()
 });
 g.restore()
}
