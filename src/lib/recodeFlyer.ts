export type RecodeFlyerPartner={name:string;logoUrl?:string|null;sponsorTier?:string};
type RecodeFlyerOptions={
 fullName:string;venue?:string;startsAt?:string;photo?:Blob|null;hostLogo?:Blob|null;
 partners?:RecodeFlyerPartner[];shareUrl?:string;skills?:string[];
};
const C={orange:'#f15a24',deep:'#b93619',amber:'#ff8248',ink:'#151915',ink2:'#202720',paper:'#fff8ef',muted:'#d9cec2'};
function rr(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number){
 ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
}
function fit(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,max:number,size:number,min=14,color=C.paper,weight=800){
 let s=size;ctx.fillStyle=color;ctx.textAlign='left';ctx.font=`${weight} ${s}px Manrope,Arial,sans-serif`;
 while(s>min&&ctx.measureText(value).width>max){s--;ctx.font=`${weight} ${s}px Manrope,Arial,sans-serif`;}
 ctx.fillText(value,x,y,max);
}
function imageFrom(url:string):Promise<HTMLImageElement|null>{return new Promise(resolve=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>resolve(i);i.onerror=()=>resolve(null);i.src=url;});}
function cover(ctx:CanvasRenderingContext2D,img:CanvasImageSource,iw:number,ih:number,x:number,y:number,w:number,h:number){
 const scale=Math.max(w/iw,h/ih),sw=w/scale,sh=h/scale;ctx.drawImage(img,(iw-sw)/2,(ih-sh)/2,sw,sh,x,y,w,h);
}
async function drawPhotoCover(ctx:CanvasRenderingContext2D,photo:Blob,x:number,y:number,w:number,h:number){
 try{
  const bitmap=await createImageBitmap(photo);
  cover(ctx,bitmap,bitmap.width,bitmap.height,x,y,w,h);
  bitmap.close();
  return;
 }catch{
  const objectUrl=URL.createObjectURL(photo);
  try{
   const image=await imageFrom(objectUrl);
   if(!image)throw new Error('The profile image could not be decoded.');
   cover(ctx,image,image.naturalWidth,image.naturalHeight,x,y,w,h);
  }finally{URL.revokeObjectURL(objectUrl);}
 }
}
function wrap(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,max:number,lineHeight:number,color:string,size:number,weight=700){
 ctx.fillStyle=color;ctx.font=`${weight} ${size}px Manrope,Arial,sans-serif`;ctx.textAlign='left';
 const words=value.split(/\\s+/);let line='',yy=y;
 for(const word of words){const next=line?line+' '+word:word;if(ctx.measureText(next).width>max&&line){ctx.fillText(line,x,yy);line=word;yy+=lineHeight;}else line=next;}
 if(line)ctx.fillText(line,x,yy);return yy;
}
export async function createRecodeFlyerBlob({fullName,venue='Mass Comm Department, Hall 2, UNIZIK, Awka',startsAt='2026-12-11T15:00:00+01:00',photo=null,partners=[],shareUrl=window.location.origin,skills=[]}:RecodeFlyerOptions):Promise<Blob>{
 const W=1080,H=1350,canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
 const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas is not available.');
 const logo=await imageFrom('/cot-family-logo.png');
 const start=new Date(startsAt),end=new Date(start);end.setDate(end.getDate()+2);
 const day=(n:Date)=>new Intl.DateTimeFormat('en-NG',{day:'2-digit',timeZone:'Africa/Lagos'}).format(n);
 const month=new Intl.DateTimeFormat('en-NG',{month:'long',year:'numeric',timeZone:'Africa/Lagos'}).format(start).toUpperCase();
 const dates=day(start)+' — '+day(end)+' '+month;
 const base=ctx.createLinearGradient(0,0,W,H);base.addColorStop(0,C.deep);base.addColorStop(.48,C.orange);base.addColorStop(1,'#ff9c59');ctx.fillStyle=base;ctx.fillRect(0,0,W,H);
 const glow=ctx.createRadialGradient(920,160,20,850,240,740);glow.addColorStop(0,'rgba(255,241,219,.52)');glow.addColorStop(.5,'rgba(255,215,175,.12)');glow.addColorStop(1,'rgba(255,215,175,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,W,900);
 ctx.save();ctx.strokeStyle='rgba(255,248,239,.16)';ctx.lineWidth=2;for(let n=0;n<9;n++){ctx.beginPath();ctx.arc(1050,210,95+n*62,0,Math.PI*2);ctx.stroke();}ctx.restore();
 rr(ctx,24,24,1032,1302,28);ctx.strokeStyle='rgba(255,248,239,.72)';ctx.lineWidth=2;ctx.stroke();
 // Header / host identity.
 rr(ctx,64,54,92,92,20);ctx.fillStyle=C.paper;ctx.fill();if(logo)ctx.drawImage(logo,70,60,80,80);
 ctx.fillStyle=C.paper;ctx.font='900 19px Manrope,Arial,sans-serif';ctx.fillText('LIFE OF FAITH',176,92);
 ctx.fillStyle='rgba(255,248,239,.82)';ctx.font='800 11px Manrope,Arial,sans-serif';ctx.fillText('CAMPUS FELLOWSHIP  ·  UNIZIK',177,116);
 ctx.textAlign='right';ctx.fillStyle=C.paper;ctx.font='900 28px Manrope,Arial,sans-serif';ctx.fillText('RECODE',1010,88);
 ctx.fillStyle='rgba(255,248,239,.78)';ctx.font='800 11px Manrope,Arial,sans-serif';ctx.fillText('1.0  /  2026',1010,112);ctx.textAlign='left';
 ctx.strokeStyle='rgba(255,248,239,.42)';ctx.beginPath();ctx.moveTo(66,176);ctx.lineTo(1014,176);ctx.stroke();
 // Editorial hero panel.
 rr(ctx,58,218,964,650,30);const panel=ctx.createLinearGradient(58,218,1022,868);panel.addColorStop(0,'#121813');panel.addColorStop(.62,'#202720');panel.addColorStop(1,'#292b25');ctx.fillStyle=panel;ctx.fill();
 ctx.save();rr(ctx,58,218,964,650,30);ctx.clip();const pglow=ctx.createRadialGradient(850,410,12,850,420,430);pglow.addColorStop(0,'rgba(241,90,36,.34)');pglow.addColorStop(1,'rgba(241,90,36,0)');ctx.fillStyle=pglow;ctx.fillRect(500,218,522,650);ctx.restore();
 rr(ctx,88,258,290,42,21);ctx.fillStyle='rgba(241,90,36,.16)';ctx.fill();ctx.strokeStyle='rgba(255,130,72,.72)';ctx.stroke();
 ctx.fillStyle=C.amber;ctx.font='800 12px Manrope,Arial,sans-serif';ctx.fillText('MY RECODE MOMENT  /  2026',108,285);
 ctx.fillStyle=C.paper;ctx.font='900 88px Manrope,Arial,sans-serif';ctx.fillText('I WILL',88,432);
 ctx.fillStyle=C.paper;ctx.font='900 88px Manrope,Arial,sans-serif';ctx.fillText('ATTEND',88,532);
 ctx.fillStyle=C.orange;ctx.font='900 132px Manrope,Arial,sans-serif';ctx.fillText('RECODE.',80,686);
 ctx.fillStyle='rgba(255,248,239,.78)';ctx.font='800 13px Manrope,Arial,sans-serif';ctx.fillText('THREE DAYS TO LEARN. CREATE. BECOME.',98,728);
 // Participant portrait.
 const px=700,py=300,pw=260,ph=420;ctx.save();rr(ctx,px,py,pw,ph,24);ctx.clip();
 if(photo){await drawPhotoCover(ctx,photo,px,py,pw,ph);}
 else{const pg=ctx.createRadialGradient(px+130,py+150,8,px+130,py+190,310);pg.addColorStop(0,'rgba(255,130,72,.72)');pg.addColorStop(1,'rgba(241,90,36,.05)');ctx.fillStyle=pg;ctx.fillRect(px,py,pw,ph);ctx.strokeStyle='rgba(255,248,239,.35)';for(let i=0;i<6;i++){ctx.beginPath();ctx.arc(px+130,py+180,48+i*35,0,Math.PI*2);ctx.stroke();}ctx.fillStyle='rgba(255,248,239,.24)';ctx.font='900 230px Manrope,Arial,sans-serif';ctx.fillText('R',px+48,py+280);}
 const shade=ctx.createLinearGradient(0,py+ph-120,0,py+ph);shade.addColorStop(0,'rgba(15,18,15,0)');shade.addColorStop(1,'rgba(15,18,15,.94)');ctx.fillStyle=shade;ctx.fillRect(px,py+ph-120,pw,120);ctx.restore();
 ctx.strokeStyle='rgba(255,130,72,.95)';ctx.lineWidth=4;rr(ctx,px,py,pw,ph,24);ctx.stroke();
 ctx.fillStyle=C.paper;ctx.font='800 11px Manrope,Arial,sans-serif';ctx.fillText('RECODE 1.0  ·  PARTICIPANT',px+16,py+ph-23);
 // Name strip.
 rr(ctx,88,772,904,60,16);ctx.fillStyle='rgba(255,248,239,.09)';ctx.fill();ctx.fillStyle=C.amber;ctx.font='800 10px Manrope,Arial,sans-serif';ctx.fillText('THIS IS MY RECODE MOMENT',108,794);
 fit(ctx,(fullName||'RECODE PARTICIPANT').trim().toUpperCase(),108,819,850,24,14,C.paper,900);
 // Event facts panel.
 rr(ctx,58,900,964,230,24);ctx.fillStyle=C.paper;ctx.fill();
 ctx.fillStyle=C.orange;ctx.font='900 12px Manrope,Arial,sans-serif';ctx.fillText('SAVE THE DATES',88,940);
 fit(ctx,dates,88,982,890,36,23,C.ink,900);
 ctx.fillStyle='#5d554d';ctx.font='700 13px Manrope,Arial,sans-serif';wrap(ctx,venue.toUpperCase(),90,1018,875,18,'#5d554d',12,700);
 ctx.fillStyle=C.orange;ctx.font='900 10px Manrope,Arial,sans-serif';ctx.fillText('SKILLS TO EXPLORE',90,1055);
 const flyerSkills=(skills.length?skills:['AI Video Creation','Graphic Design','Social Media Ads','Video Editing','Web Development']).slice(0,5);
 flyerSkills.forEach((skill,index)=>{const col=index%3,row=Math.floor(index/3),x=90+col*300,y=1068+row*32,w=280;rr(ctx,x,y,w,25,12);ctx.fillStyle='#f5e7d8';ctx.fill();ctx.fillStyle=C.ink;ctx.font='800 10px Manrope,Arial,sans-serif';ctx.textAlign='center';ctx.fillText(skill.length>31?skill.slice(0,29)+'…':skill,x+w/2,y+17,w-12);ctx.textAlign='left';});
 // Partner marks.
 const approved=(partners||[]).filter(p=>p.name).slice(0,3);
 if(approved.length){ctx.fillStyle='rgba(255,248,239,.92)';ctx.font='800 9px Manrope,Arial,sans-serif';ctx.fillText('WITH SUPPORT FROM',72,1165);
  const d=54,g=22,total=approved.length*d+(approved.length-1)*g;let x=(W-total)/2;
  for(const p of approved){ctx.save();ctx.beginPath();ctx.arc(x+d/2,1198,d/2,0,Math.PI*2);ctx.fillStyle=C.paper;ctx.fill();ctx.clip();const im=p.logoUrl?await imageFrom(p.logoUrl):null;
   if(im){const s=Math.min((d-14)/im.width,(d-14)/im.height),w=im.width*s,h=im.height*s;ctx.drawImage(im,x+(d-w)/2,1198-h/2,w,h);}
   else{ctx.fillStyle=C.ink;ctx.font='900 18px Manrope,Arial,sans-serif';ctx.textAlign='center';ctx.fillText(p.name.slice(0,2).toUpperCase(),x+d/2,1205);ctx.textAlign='left';}
   ctx.restore();ctx.strokeStyle='rgba(255,248,239,.9)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x+d/2,1198,d/2,0,Math.PI*2);ctx.stroke();ctx.fillStyle=C.paper;ctx.font='700 8px Manrope,Arial,sans-serif';ctx.textAlign='center';ctx.fillText(p.name.length>15?p.name.slice(0,13)+'…':p.name,x+d/2,1237,108);ctx.textAlign='left';x+=d+g;
  }
 }else{ctx.fillStyle='rgba(255,248,239,.9)';ctx.font='800 9px Manrope,Arial,sans-serif';ctx.fillText('HOSTED BY LIFE OF FAITH CAMPUS FELLOWSHIP  ·  UNIZIK',72,1200);}
 // Live share destination: generated at the moment the user taps Share.
 ctx.strokeStyle='rgba(255,248,239,.5)';ctx.beginPath();ctx.moveTo(72,1270);ctx.lineTo(1008,1270);ctx.stroke();
 ctx.fillStyle=C.paper;ctx.font='900 12px Manrope,Arial,sans-serif';ctx.fillText('INVITE SOMEONE TO JOIN YOU',72,1298);
 rr(ctx,72,1307,936,28,14);ctx.fillStyle='rgba(255,248,239,.18)';ctx.fill();
 fit(ctx,shareUrl,90,1327,900,17,11,C.paper,900);
 return await new Promise<Blob>((resolve,reject)=>{try{canvas.toBlob(b=>b?resolve(b):reject(new Error('Could not create the RECODE flyer image.')),'image/png');}catch{reject(new Error('A flyer image could not be processed.'));}});
}
