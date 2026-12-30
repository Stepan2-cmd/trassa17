const farDepth=-12,cameraZ=1.24,lens=70.8,eye=2.19,metreWidth=2.5;
const roadHalf=z=>lens/Math.max(.055,cameraZ-z),worldScale=z=>roadHalf(z)/149;
// z grows towards the camera. All moving objects and the road sample the
// same world coordinate, including on an incline or across a sector boundary.
const depthAtY=y=>cameraZ-lens*eye/Math.max(.001,y-horizon);
function elevation(q){
 return .55*Math.sin(2.46*q)+.16*Math.sin(5.42*q+.4)+.036*Math.sin(11*q)
}
function grade(q){return (elevation(q+.02)-elevation(q-.02))/.04}
function roadProfile(z,k){
 const d=restDepth-z,q=s.distance+d;
 const fade=1/(1+1.15*d*d);
 const rise=(elevation(q)-elevation(s.distance))*fade;
 const bend=(.87*Math.sin(1.43*s.distance+.87*d)+.38*Math.sin(3.21*s.distance+1.6*d));
 const offset=1.65*bend*d*d/(.56+d*d)*fade;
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
const raster=document.createElement('canvas'),rw=400,rh=350,pad=54,texWidth=rw+2*pad;raster.width=rw;raster.height=rh;
const rg=raster.getContext('2d'),pixels=rg.createImageData(rw,rh),rows=[];
function prepareRoad(){
 if(!art.pavement.naturalWidth)return;const levels=new Map();
 function mip(w,h){let key=w+','+h;if(levels.has(key))return levels.get(key);let c=document.createElement('canvas');c.width=w;c.height=h;let ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(art.pavement,0,0,w,h);let data=ctx.getImageData(0,0,w,h).data;levels.set(key,data);return data}
 const level=n=>clamp(Math.round(Math.log2(Math.max(1,n))),0,8);
 for(let j=0;j<rh+36;j++){
 const y=horizon+(j+.5)*(H-horizon)/rh,z=depthAtY(y),k=roadHalf(z);
 const w=1024>>level(1024/(8*k)),h=1024>>level(1024*Math.abs(depthAtY(y+(H-horizon)/rh)-z)/.92);
 const xs=new Int32Array(texWidth);
 for(let x=0;x<texWidth;x++){let u=(x-pad+.5-200)/k;if(Math.abs(u)>3.9)u=Math.sign(u)*(2.2+Math.abs(((Math.abs(u)-3.9)%3.4)-1.7));const sx=clamp((u/8+.5)*w,0,w-1.001);xs[x]=sx*256}
 rows.push({src:mip(w,h),xs,w,h,z,k})}}
function drawGround(){
 if(!rows.length)prepareRoad();if(!rows.length)return;
 // Invert the projected scan lines in one pass. Interpolate depth for
 // continuous texture motion. Reuse the prefiltered pavement and UV maps.
 const out=pixels.data;
 let i=0,lo=roadProfile(rows[0].z,rows[0].k),hi=roadProfile(rows[1].z,rows[1].k);
 for(let j=0;j<rh;j++){
   const y=horizon+(j+.5)*(H-horizon)/rh;
   while(hi[1]<y&&i<rows.length-2){
     i++;lo=hi;hi=roadProfile(rows[i+1].z,rows[i+1].k)
   }
   const t=clamp((y-lo[1])/Math.max(.01,hi[1]-lo[1]),0,1);
   const z=rows[i].z+(rows[i+1].z-rows[i].z)*t;
   const shift=lo[0]+(hi[0]-lo[0])*t-200;
   const start=pad-Math.round(shift);
   const {src,xs,w,h}=rows[i+(t>.5?1:0)];
   const fine=(Math.round(shift)-shift)*w*32/rows[i].k|0;
   let v=(z-s.distance)/.92;v=(v-Math.floor(v))*h;
   const row=Math.floor(v),a=row*w*4,b=((row+1)%h)*w*4,fy=(v-row)*256|0;
   const alpha=255*clamp((y-horizon-2)/30,0,1);
   const light=256+Math.round(18*grade(s.distance+restDepth-z)*clamp((y-horizon-8)/95,0,1));
   for(let x=start,ptr=j*rw*4;x<start+rw;x++,ptr+=4){
     let uv=xs[x]+fine;
     if(uv<0)uv=0;
     if(uv>=(w-1)*256)uv=(w-1)*256-1;
     const offset=(uv>>8)*4,p=a+offset,q=b+offset,f=uv&255;
     for(let c=0;c<3;c++){
       const u=(src[p+c]<<8)+(src[p+c+4]-src[p+c])*f;
       const v0=(src[q+c]<<8)+(src[q+c+4]-src[q+c])*f;
       out[ptr+c]=((((u<<8)+(v0-u)*fy)>>>8)*light)>>>16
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
