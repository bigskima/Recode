export type RecodeFlyerPartner={name:string;logoUrl?:string|null;sponsorTier?:string};
type RecodeFlyerOptions={
 fullName:string;
 venue?:string;
 startsAt?:string;
 photo?:Blob|null;
 hostLogo?:Blob|null;
 partners?:RecodeFlyerPartner[];
};

const PALETTE={
 orange:'#ff642b',
 orangeDeep:'#e94b1e',
 amber:'#ff9d50',
 ink:'#171916',
 inkSoft:'#252922',
 paper:'#fff7ed',
 cream:'#ffead7',
 muted:'#cfc4b8',
};

function roundedRect(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number){
 ctx.beginPath();
 ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);
 ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
 ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);
 ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
}

function drawText(ctx:CanvasRenderingContext2D,text:string,x:number,y:number,width:number,size:number,min=12,weight=800,color=PALETTE.paper){
 let fontSize=size;
 ctx.textAlign='left';ctx.fillStyle=color;
 while(fontSize>min){
  ctx.font=`${weight} ${fontSize}px Manrope,Arial,sans-serif`;
  if(ctx.measureText(text).width<=width)break;
  fontSize--;
 }
 ctx.fillText(text,x,y,width);
}

function loadFlyerImage(url:string):Promise<HTMLImageElement|null>{
 return new Promise(resolve=>{
  const image=new Image();image.crossOrigin='anonymous';
  image.onload=()=>resolve(image);image.onerror=()=>resolve(null);image.src=url;
 });
}

function drawCover(ctx:CanvasRenderingContext2D,image:CanvasImageSource,sourceWidth:number,sourceHeight:number,x:number,y:number,w:number,h:number){
 const scale=Math.max(w/sourceWidth,h/sourceHeight),sw=w/scale,sh=h/scale;
 ctx.drawImage(image,(sourceWidth-sw)/2,(sourceHeight-sh)/2,sw,sh,x,y,w,h);
}

export async function createRecodeFlyerBlob({
 fullName,
 venue='Mass Comm Department, Hall 2, UNIZIK, Awka',
 startsAt='2026-12-11T15:00:00+01:00',
 photo=null,
 hostLogo=null,
 partners=[],
}:RecodeFlyerOptions):Promise<Blob>{
 const canvas=document.createElement('canvas');
 canvas.width=1080;canvas.height=1350;
 const ctx=canvas.getContext('2d');
 if(!ctx)throw new Error('Canvas is not available in this browser.');

 const {orange,orangeDeep,amber,ink,inkSoft,paper,cream,muted}=PALETTE;
 const start=new Date(startsAt),end=new Date(start);end.setDate(end.getDate()+2);
 const dateDay=(d:Date)=>new Intl.DateTimeFormat('en-NG',{day:'2-digit',timeZone:'Africa/Lagos'}).format(d);
 const monthYear=new Intl.DateTimeFormat('en-NG',{month:'long',year:'numeric',timeZone:'Africa/Lagos'}).format(start).toUpperCase();
 const dateLabel=`${dateDay(start)}—${dateDay(end)} ${monthYear}`;

 // Rich orange field with layered light, grain-like geometry and oversized rings.
 const base=ctx.createLinearGradient(0,0,1080,1350);
 base.addColorStop(0,orangeDeep);base.addColorStop(.48,orange);base.addColorStop(1,'#ff8b43');
 ctx.fillStyle=base;ctx.fillRect(0,0,1080,1350);
 const glow=ctx.createRadialGradient(860,270,18,850,280,690);
 glow.addColorStop(0,'rgba(255,226,184,.48)');glow.addColorStop(.52,'rgba(255,190,125,.13)');glow.addColorStop(1,'rgba(255,120,55,0)');
 ctx.fillStyle=glow;ctx.fillRect(0,0,1080,900);
 ctx.save();ctx.globalAlpha=.2;ctx.strokeStyle='#fff1df';ctx.lineWidth=2;
 for(let i=0;i<8;i++){ctx.beginPath();ctx.arc(990,210,80+i*52,0,Math.PI*2);ctx.stroke();}
 ctx.restore();
 ctx.save();ctx.globalAlpha=.12;ctx.fillStyle='#542514';
 for(let y=22;y<1350;y+=26)for(let x=22;x<1080;x+=26){ctx.beginPath();ctx.arc(x,y,1.2,0,Math.PI*2);ctx.fill();}
 ctx.restore();

 // Border and editorial header.
 ctx.strokeStyle='rgba(255,247,237,.68)';ctx.lineWidth=2;roundedRect(ctx,24,24,1032,1302,26);ctx.stroke();
 ctx.fillStyle=paper;ctx.font='900 17px Manrope,Arial,sans-serif';ctx.fillText('LIFE OF FAITH',70,91);
 ctx.fillStyle='rgba(255,247,237,.78)';ctx.font='800 11px Manrope,Arial,sans-serif';ctx.fillText('CAMPUS FELLOWSHIP  ·  UNIZIK',72,116);
 if(hostLogo){
  try{
   const logo=await createImageBitmap(hostLogo);
   roundedRect(ctx,868,56,140,92,17);ctx.fillStyle=paper;ctx.fill();
   const scale=Math.min(116/logo.width,68/logo.height),w=logo.width*scale,h=logo.height*scale;
   ctx.drawImage(logo,880+(116-w)/2,68+(68-h)/2,w,h);logo.close();
  }catch{/* The text host identity remains visible if the optional logo cannot be read. */}
 }
 ctx.textAlign='right';ctx.fillStyle=paper;ctx.font='900 28px Manrope,Arial,sans-serif';ctx.fillText('RECODE',1007,198);
 ctx.fillStyle='rgba(255,247,237,.78)';ctx.font='800 11px Manrope,Arial,sans-serif';ctx.fillText('1.0  /  UNIZIK',1007,220);
 ctx.textAlign='left';
 ctx.strokeStyle='rgba(255,247,237,.52)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(70,164);ctx.lineTo(1010,164);ctx.stroke();

 // Main dark poster panel.
 roundedRect(ctx,58,252,964,626,30);
 const panel=ctx.createLinearGradient(58,252,950,878);
 panel.addColorStop(0,'#151a16');panel.addColorStop(.62,'#20251f');panel.addColorStop(1,'#2c2b25');
 ctx.fillStyle=panel;ctx.fill();
 ctx.save();roundedRect(ctx,58,252,964,626,30);ctx.clip();
 const panelGlow=ctx.createRadialGradient(828,452,8,830,475,390);
 panelGlow.addColorStop(0,'rgba(255,100,43,.36)');panelGlow.addColorStop(1,'rgba(255,100,43,0)');
 ctx.fillStyle=panelGlow;ctx.fillRect(550,252,472,626);
 ctx.restore();

 roundedRect(ctx,88,290,300,42,21);ctx.fillStyle='rgba(255,100,43,.15)';ctx.fill();
 ctx.strokeStyle='rgba(255,157,80,.65)';ctx.lineWidth=1;ctx.stroke();
 ctx.fillStyle='#ffb17c';ctx.font='800 12px Manrope,Arial,sans-serif';ctx.fillText('MY RECODE MOMENT  /  2026',108,317);

 ctx.fillStyle=paper;ctx.font='900 102px Manrope,Arial,sans-serif';ctx.fillText('COUNT',88,466);
 ctx.fillStyle=paper;ctx.font='900 102px Manrope,Arial,sans-serif';ctx.fillText('ME',88,570);
 ctx.fillStyle=orange;ctx.font='900 174px Manrope,Arial,sans-serif';ctx.fillText('IN.',78,742);
 ctx.fillStyle='rgba(255,247,237,.75)';ctx.font='800 13px Manrope,Arial,sans-serif';ctx.fillText('I’M SHOWING UP FOR WHAT’S NEXT.',98,782);

 // Portrait gets a designed gallery treatment; the fallback is an abstract orange monogram.
 const px=680,py=330,pw=276,ph=430;
 ctx.save();roundedRect(ctx,px,py,pw,ph,22);ctx.clip();
 if(photo){
  try{const bitmap=await createImageBitmap(photo);drawCover(ctx,bitmap,bitmap.width,bitmap.height,px,py,pw,ph);bitmap.close();}
  catch{ctx.fillStyle=inkSoft;ctx.fillRect(px,py,pw,ph);}
 }else{
  const portraitGlow=ctx.createRadialGradient(px+140,py+145,12,px+140,py+210,310);
  portraitGlow.addColorStop(0,'rgba(255,157,80,.68)');portraitGlow.addColorStop(1,'rgba(255,100,43,.04)');
  ctx.fillStyle=portraitGlow;ctx.fillRect(px,py,pw,ph);
  ctx.strokeStyle='rgba(255,247,237,.35)';ctx.lineWidth=2;
  for(let i=0;i<6;i++){ctx.beginPath();ctx.arc(px+138,py+195,54+i*34,0,Math.PI*2);ctx.stroke();}
  ctx.fillStyle='rgba(255,247,237,.22)';ctx.font='900 250px Manrope,Arial,sans-serif';ctx.fillText('R',px+57,py+284);
 }
 const shade=ctx.createLinearGradient(0,py+ph-130,0,py+ph);
 shade.addColorStop(0,'rgba(23,25,22,0)');shade.addColorStop(1,'rgba(23,25,22,.94)');
 ctx.fillStyle=shade;ctx.fillRect(px,py+ph-130,pw,130);
 ctx.restore();
 ctx.strokeStyle='rgba(255,157,80,.95)';ctx.lineWidth=4;roundedRect(ctx,px,py,pw,ph,22);ctx.stroke();
 ctx.fillStyle=paper;ctx.font='800 12px Manrope,Arial,sans-serif';ctx.fillText('RECODE 1.0  ·  PARTICIPANT',px+17,py+ph-24);

 // Participant identity ribbon.
 roundedRect(ctx,88,816,904,46,15);ctx.fillStyle='rgba(255,247,237,.09)';ctx.fill();
 ctx.fillStyle=amber;ctx.font='800 10px Manrope,Arial,sans-serif';ctx.fillText('THIS IS MY RECODE MOMENT',108,835);
 drawText(ctx,(fullName||'RECODE PARTICIPANT').trim().toUpperCase(),108,853,840,22,14,900,paper);

 // Event details: bold simple, not a crowded block.
 roundedRect(ctx,58,918,964,178,23);ctx.fillStyle=paper;ctx.fill();
 ctx.fillStyle=orangeDeep;ctx.font='900 13px Manrope,Arial,sans-serif';ctx.fillText('SAVE THE DATES',88,956);
 ctx.fillStyle=ink;ctx.font='900 36px Manrope,Arial,sans-serif';drawText(ctx,dateLabel,88,1003,890,36,22,900,ink);
 ctx.fillStyle='#5f574e';ctx.font='700 15px Manrope,Arial,sans-serif';drawText(ctx,venue.toUpperCase(),90,1053,880,15,11,700,'#5f574e');

 // Compact circular partner marks: only enabled flyer partners, never oversized cards.
 const approved=(partners||[]).filter(p=>p.name).slice(0,3);
 if(approved.length){
  ctx.fillStyle='rgba(255,247,237,.9)';ctx.font='800 10px Manrope,Arial,sans-serif';ctx.fillText('WITH SUPPORT FROM',72,1142);
  const diameter=68,gap=28,total=approved.length*diameter+(approved.length-1)*gap;
  let x=(1080-total)/2;
  for(const partner of approved){
   ctx.save();ctx.beginPath();ctx.arc(x+diameter/2,1197,diameter/2,0,Math.PI*2);ctx.fillStyle=paper;ctx.fill();ctx.clip();
   const logo=partner.logoUrl?await loadFlyerImage(partner.logoUrl):null;
   if(logo){
    const size=diameter-16,scale=Math.min(size/logo.width,size/logo.height),w=logo.width*scale,h=logo.height*scale;
    ctx.drawImage(logo,x+(diameter-w)/2,1197-h/2,w,h);
   }else{
    ctx.fillStyle=ink;ctx.font='900 22px Manrope,Arial,sans-serif';ctx.textAlign='center';
    ctx.fillText(partner.name.trim().slice(0,2).toUpperCase(),x+diameter/2,1205);ctx.textAlign='left';
   }
   ctx.restore();
   ctx.strokeStyle='rgba(255,247,237,.9)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x+diameter/2,1197,diameter/2,0,Math.PI*2);ctx.stroke();
   ctx.fillStyle=paper;ctx.font='700 9px Manrope,Arial,sans-serif';ctx.textAlign='center';
   const shortName=partner.name.length>15?partner.name.slice(0,13).trim()+'…':partner.name;
   ctx.fillText(shortName,x+diameter/2,1252,106);ctx.textAlign='left';
   x+=diameter+gap;
  }
 }else{
  ctx.fillStyle='rgba(255,247,237,.9)';ctx.font='800 11px Manrope,Arial,sans-serif';
  ctx.fillText('HOSTED BY LIFE OF FAITH CAMPUS FELLOWSHIP  ·  UNIZIK',72,1208);
 }
 ctx.strokeStyle='rgba(255,247,237,.55)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(72,1290);ctx.lineTo(1008,1290);ctx.stroke();
 ctx.fillStyle=paper;ctx.font='900 16px Manrope,Arial,sans-serif';ctx.fillText('LEARN IT.  CREATE IT.  RECODE IT.',72,1318);
 ctx.textAlign='right';ctx.fillStyle='#ffe2c9';ctx.font='900 12px Manrope,Arial,sans-serif';ctx.fillText('THREE DAYS  ·  ALL FREE',1008,1318);ctx.textAlign='left';

 return await new Promise<Blob>((resolve,reject)=>{
  try{canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Could not create the RECODE flyer image.')),'image/png');}
  catch{reject(new Error('A flyer image could not be processed. Please try again.'));}
 });
}
