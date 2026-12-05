export type RecodeFlyerPartner={name:string;logoUrl?:string|null;sponsorTier?:string};
type RecodeFlyerOptions={
 fullName:string;venue?:string;startsAt?:string;photo?:Blob|null;hostLogo?:Blob|null;
 partners?:RecodeFlyerPartner[];shareUrl?:string;skills?:string[];
};
const C={orange:'#f15a24',deep:'#a9361c',amber:'#ff9a61',ink:'#171c18',panel:'#222a24',paper:'#fff8ef',muted:'#d9cec2'};
function rr(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number){
 ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
}
function fit(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,max:number,size:number,min=14,color=C.paper,weight=800){
 let s=size;ctx.fillStyle=color;ctx.textAlign='left';ctx.font=`${weight} ${s}px Manrope,Arial,sans-serif`;
 while(s>min&&ctx.measureText(value).width>max){s--;ctx.font=`${weight} ${s}px Manrope,Arial,sans-serif`;}
 ctx.fillText(value,x,y,max);
}
function wrap(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,max:number,lineHeight:number,color:string,size:number,weight=700){
 ctx.fillStyle=color;ctx.font=`${weight} ${size}px Manrope,Arial,sans-serif`;ctx.textAlign='left';
 const words=value.split(/\s+/);let line='',yy=y;
 for(const word of words){const next=line?line+' '+word:word;if(ctx.measureText(next).width>max&&line){ctx.fillText(line,x,yy);line=word;yy+=lineHeight;}else line=next;}
 if(line)ctx.fillText(line,x,yy);return yy;
}
function imageFrom(url:string):Promise<HTMLImageElement|null>{return new Promise(resolve=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>resolve(i);i.onerror=()=>resolve(null);i.src=url;});}
function cover(ctx:CanvasRenderingContext2D,img:CanvasImageSource,iw:number,ih:number,x:number,y:number,w:number,h:number){
 const scale=Math.max(w/iw,h/ih),sw=w/scale,sh=h/scale;ctx.drawImage(img,(iw-sw)/2,(ih-sh)/2,sw,sh,x,y,w,h);
}
async function drawPhotoCover(ctx:CanvasRenderingContext2D,photo:Blob,x:number,y:number,w:number,h:number){
 try{const bitmap=await createImageBitmap(photo);cover(ctx,bitmap,bitmap.width,bitmap.height,x,y,w,h);bitmap.close();}
 catch{const objectUrl=URL.createObjectURL(photo);try{const image=await imageFrom(objectUrl);if(!image)throw new Error('The profile image could not be decoded.');cover(ctx,image,image.naturalWidth,image.naturalHeight,x,y,w,h);}finally{URL.revokeObjectURL(objectUrl);}}
}
function drawSkill(ctx:CanvasRenderingContext2D,label:string,x:number,y:number,w:number){
 rr(ctx,x,y,w,48,13);ctx.fillStyle='#263129';ctx.fill();ctx.strokeStyle='rgba(255,248,239,.16)';ctx.lineWidth=1;ctx.stroke();
 ctx.beginPath();ctx.arc(x+18,y+24,5,0,Math.PI*2);ctx.fillStyle=C.amber;ctx.fill();
 fit(ctx,label,x+34,y+30,w-48,17,12,C.paper,800);
}
export async function createRecodeFlyerBlob({fullName,venue='Mass Comm Department, Hall 2, UNIZIK, Awka',startsAt='2026-12-11T15:00:00+01:00',photo=null,partners=[],shareUrl=window.location.origin,skills=[]}:RecodeFlyerOptions):Promise<Blob>{
 const W=1080,H=1350,canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
 const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas is not available.');
 const logo=await imageFrom('/cot-family-logo.png');
 const start=new Date(startsAt),end=new Date(start);end.setDate(end.getDate()+2);
 const day=(n:Date)=>new Intl.DateTimeFormat('en-NG',{day:'2-digit',timeZone:'Africa/Lagos'}).format(n);
 const month=new Intl.DateTimeFormat('en-NG',{month:'long',year:'numeric',timeZone:'Africa/Lagos'}).format(start).toUpperCase();
 const dates=day(start)+' — '+day(end)+' '+month;
 const selectedSkills=(skills.length?skills:['AI Video Creation','Smartphone Graphic Design','Social Media Ads','Content Creation & Video Editing','Smartphone Web Development']).slice(0,5);
 const bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#101511');bg.addColorStop(.58,'#202720');bg.addColorStop(1,'#121713');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 const glow=ctx.createRadialGradient(930,180,20,850,250,720);glow.addColorStop(0,'rgba(241,90,36,.23)');glow.addColorStop(1,'rgba(241,90,36,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,W,760);
 ctx.save();ctx.strokeStyle='rgba(255,248,239,.08)';ctx.lineWidth=2;for(let n=0;n<8;n++){ctx.beginPath();ctx.arc(1050,190,90+n*62,0,Math.PI*2);ctx.stroke();}ctx.restore();
 rr(ctx,24,24,1032,1302,28);ctx.strokeStyle='rgba(255,248,239,.32)';ctx.lineWidth=2;ctx.stroke();
 // Host identity remains the lead brand; RECODE is the event name.
 rr(ctx,66,54,88,88,20);ctx.fillStyle=C.paper;ctx.fill();if(logo)ctx.drawImage(logo,72,60,76,76);
 ctx.fillStyle=C.paper;ctx.font='900 19px Manrope,Arial,sans-serif';ctx.fillText('LIFE OF FAITH',174,91);
 ctx.fillStyle='#e6d8cb';ctx.font='800 11px Manrope,Arial,sans-serif';ctx.fillText('CAMPUS FELLOWSHIP · UNIZIK',175,116);
 ctx.textAlign='right';ctx.fillStyle=C.paper;ctx.font='900 28px Manrope,Arial,sans-serif';ctx.fillText('RECODE',1010,88);
 ctx.fillStyle=C.amber;ctx.font='800 11px Manrope,Arial,sans-serif';ctx.fillText('1.0  /  2026',1010,112);ctx.textAlign='left';
 ctx.strokeStyle='rgba(255,248,239,.2)';ctx.beginPath();ctx.moveTo(66,170);ctx.lineTo(1014,170);ctx.stroke();
 // High-contrast hero: no text sits directly on the orange glow.
 rr(ctx,58,198,964,486,28);ctx.fillStyle=C.panel;ctx.fill();
 rr(ctx,58,198,12,486,6);ctx.fillStyle=C.orange;ctx.fill();
 rr(ctx,94,232,235,36,18);ctx.fillStyle='#3a261e';ctx.fill();
 ctx.fillStyle='#ffd0b5';ctx.font='800 11px Manrope,Arial,sans-serif';ctx.fillText('THREE DAYS · FREE ENTRY',112,256);
 ctx.fillStyle=C.paper;ctx.font='900 88px Manrope,Arial,sans-serif';ctx.fillText('I WILL',96,390);
 ctx.fillStyle=C.paper;ctx.font='900 88px Manrope,Arial,sans-serif';ctx.fillText('ATTEND',96,484);
 ctx.fillStyle=C.amber;ctx.font='900 50px Manrope,Arial,sans-serif';ctx.fillText('RECODE 1.0',98,552);
 ctx.fillStyle='#e5ded4';ctx.font='800 13px Manrope,Arial,sans-serif';ctx.fillText('LEARN IT. CREATE IT. RECODE IT.',101,584);
 const px=720,py=242,pw=246,ph=370;ctx.save();rr(ctx,px,py,pw,ph,22);ctx.clip();
 if(photo)await drawPhotoCover(ctx,photo,px,py,pw,ph);
 else{const pg=ctx.createRadialGradient(px+123,py+145,8,px+123,py+190,280);pg.addColorStop(0,'rgba(255,130,72,.58)');pg.addColorStop(1,'rgba(241,90,36,.05)');ctx.fillStyle=pg;ctx.fillRect(px,py,pw,ph);ctx.strokeStyle='rgba(255,248,239,.3)';for(let i=0;i<6;i++){ctx.beginPath();ctx.arc(px+123,py+180,42+i*34,0,Math.PI*2);ctx.stroke();}ctx.fillStyle='rgba(255,248,239,.28)';ctx.font='900 220px Manrope,Arial,sans-serif';ctx.fillText('R',px+44,py+275);}
 const shade=ctx.createLinearGradient(0,py+ph-100,0,py+ph);shade.addColorStop(0,'rgba(15,18,15,0)');shade.addColorStop(1,'rgba(15,18,15,.92)');ctx.fillStyle=shade;ctx.fillRect(px,py+ph-100,pw,100);ctx.restore();
 ctx.strokeStyle='rgba(255,154,97,.9)';ctx.lineWidth=4;rr(ctx,px,py,pw,ph,22);ctx.stroke();
 ctx.fillStyle=C.paper;ctx.font='800 10px Manrope,Arial,sans-serif';ctx.fillText('RECODE 1.0 · PARTICIPANT',px+14,py+ph-20);
 rr(ctx,94,624,872,42,12);ctx.fillStyle='#303a32';ctx.fill();
 ctx.fillStyle=C.amber;ctx.font='800 9px Manrope,Arial,sans-serif';ctx.fillText('THIS IS MY RECODE MOMENT',112,641);
 fit(ctx,(fullName||'RECODE PARTICIPANT').trim().toUpperCase(),112,659,830,19,12,C.paper,900);
 // Compact skills panel: five confirmed learning areas, no paragraphs.
 rr(ctx,58,710,964,274,24);ctx.fillStyle=C.paper;ctx.fill();
 ctx.fillStyle='#8e381e';ctx.font='900 13px Manrope,Arial,sans-serif';ctx.fillText("SKILLS YOU'LL EXPLORE",88,752);
 const positions=[[88,772],[550,772],[88,832],[550,832],[88,892]];
 selectedSkills.forEach((skill,index)=>drawSkill(ctx,skill,positions[index][0],positions[index][1],430));
 // Event facts and a bold, high-contrast destination link.
 rr(ctx,58,1010,964,296,24);ctx.fillStyle='#202720';ctx.fill();
 ctx.fillStyle=C.amber;ctx.font='900 12px Manrope,Arial,sans-serif';ctx.fillText('SAVE THE DATES',88,1054);
 fit(ctx,dates,88,1100,880,34,23,C.paper,900);
 wrap(ctx,venue.toUpperCase(),90,1140,850,22,'#e7ddd2',16,800);
 const approved=(partners||[]).filter(p=>p.name).slice(0,3);
 if(approved.length){
  ctx.fillStyle='#d8cfc4';ctx.font='800 9px Manrope,Arial,sans-serif';ctx.fillText('WITH SUPPORT FROM',88,1202);
  const d=42,g=16,total=approved.length*d+(approved.length-1)*g;let x=88;
  for(const partner of approved){ctx.save();ctx.beginPath();ctx.arc(x+d/2,1240,d/2,0,Math.PI*2);ctx.fillStyle=C.paper;ctx.fill();ctx.clip();const im=partner.logoUrl?await imageFrom(partner.logoUrl):null;
   if(im){const scale=Math.min((d-10)/im.width,(d-10)/im.height),w=im.width*scale,h=im.height*scale;ctx.drawImage(im,x+(d-w)/2,1240-h/2,w,h);}
   else{ctx.fillStyle=C.ink;ctx.font='900 15px Manrope,Arial,sans-serif';ctx.textAlign='center';ctx.fillText(partner.name.slice(0,2).toUpperCase(),x+d/2,1245);ctx.textAlign='left';}
   ctx.restore();ctx.strokeStyle='rgba(255,248,239,.72)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x+d/2,1240,d/2,0,Math.PI*2);ctx.stroke();x+=d+g;
  }
 }
 rr(ctx,88,1260,904,42,12);ctx.fillStyle=C.paper;ctx.fill();
 ctx.fillStyle='#171c18';ctx.font='900 18px Manrope,Arial,sans-serif';ctx.textAlign='center';fit(ctx,shareUrl,110,1287,860,18,13,'#171c18',900);ctx.textAlign='left';
 return await new Promise<Blob>((resolve,reject)=>{try{canvas.toBlob(b=>b?resolve(b):reject(new Error('Could not create the RECODE flyer image.')),'image/png');}catch{reject(new Error('A flyer image could not be processed.'));}});
}


export async function createRecodeMainFlyerBlob({venue='Mass Comm Department, Hall 2, UNIZIK, Awka',startsAt='2026-12-11T15:00:00+01:00',shareUrl=window.location.origin,skills=[]}:{venue?:string;startsAt?:string;shareUrl?:string;skills?:string[]}):Promise<Blob>{
 const W=1080,H=1350,canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
 const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas is not available.');
 const logo=await imageFrom('/cot-family-logo.png');
 const start=new Date(startsAt),end=new Date(start);end.setDate(end.getDate()+2);
 const day=(n:Date)=>new Intl.DateTimeFormat('en-NG',{day:'2-digit',timeZone:'Africa/Lagos'}).format(n);
 const month=new Intl.DateTimeFormat('en-NG',{month:'long',year:'numeric',timeZone:'Africa/Lagos'}).format(start).toUpperCase();
 const dates=day(start)+' — '+day(end)+' '+month;
 const selectedSkills=(skills.length?skills:['AI Video Creation','Smartphone Graphic Design','Social Media Ads','Content Creation & Video Editing','Smartphone Web Development']).slice(0,5);
 const bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#111713');bg.addColorStop(.62,'#242d26');bg.addColorStop(1,'#121713');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 const glow=ctx.createRadialGradient(930,190,20,850,260,740);glow.addColorStop(0,'rgba(241,90,36,.24)');glow.addColorStop(1,'rgba(241,90,36,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,W,800);
 rr(ctx,24,24,1032,1302,28);ctx.strokeStyle='rgba(255,248,239,.34)';ctx.lineWidth=2;ctx.stroke();
 rr(ctx,66,54,88,88,20);ctx.fillStyle=C.paper;ctx.fill();if(logo)ctx.drawImage(logo,72,60,76,76);
 ctx.fillStyle=C.paper;ctx.font='900 19px Manrope,Arial,sans-serif';ctx.fillText('LIFE OF FAITH',174,91);
 ctx.fillStyle='#e6d8cb';ctx.font='800 11px Manrope,Arial,sans-serif';ctx.fillText('CAMPUS FELLOWSHIP · UNIZIK',175,116);
 ctx.textAlign='right';ctx.fillStyle=C.paper;ctx.font='900 28px Manrope,Arial,sans-serif';ctx.fillText('RECODE',1010,88);
 ctx.fillStyle=C.amber;ctx.font='800 11px Manrope,Arial,sans-serif';ctx.fillText('1.0  /  2026',1010,112);ctx.textAlign='left';
 ctx.strokeStyle='rgba(255,248,239,.2)';ctx.beginPath();ctx.moveTo(66,170);ctx.lineTo(1014,170);ctx.stroke();
 rr(ctx,58,198,964,395,28);ctx.fillStyle=C.panel;ctx.fill();
 rr(ctx,58,198,12,395,6);ctx.fillStyle=C.orange;ctx.fill();
 rr(ctx,94,232,250,38,19);ctx.fillStyle='#3a261e';ctx.fill();
 ctx.fillStyle='#ffd0b5';ctx.font='800 12px Manrope,Arial,sans-serif';ctx.fillText('11—13 DECEMBER 2026',112,257);
 ctx.fillStyle=C.paper;ctx.font='900 104px Manrope,Arial,sans-serif';ctx.fillText('LEARN IT.',96,390);
 ctx.fillStyle=C.paper;ctx.font='900 104px Manrope,Arial,sans-serif';ctx.fillText('CREATE IT.',96,500);
 ctx.fillStyle=C.amber;ctx.font='900 58px Manrope,Arial,sans-serif';ctx.fillText('RECODE IT.',98,564);
 rr(ctx,58,625,964,340,24);ctx.fillStyle=C.paper;ctx.fill();
 ctx.fillStyle='#8e381e';ctx.font='900 14px Manrope,Arial,sans-serif';ctx.fillText("SKILLS YOU'LL EXPLORE",88,671);
 const positions=[[88,695],[550,695],[88,755],[550,755],[88,815]];
 selectedSkills.forEach((skill,index)=>drawSkill(ctx,skill,positions[index][0],positions[index][1],430));
 rr(ctx,58,994,964,312,24);ctx.fillStyle=C.panel;ctx.fill();
 ctx.fillStyle=C.amber;ctx.font='900 12px Manrope,Arial,sans-serif';ctx.fillText('FREE · PRACTICAL · OPEN TO ALL',88,1038);
 fit(ctx,dates,88,1087,880,34,24,C.paper,900);
 wrap(ctx,venue.toUpperCase(),90,1128,850,22,'#e7ddd2',16,800);
 rr(ctx,88,1225,904,58,13);ctx.fillStyle=C.paper;ctx.fill();
 ctx.fillStyle=C.ink;ctx.font='900 22px Manrope,Arial,sans-serif';fit(ctx,shareUrl,110,1262,860,22,14,C.ink,900);
 return await new Promise<Blob>((resolve,reject)=>{try{canvas.toBlob(b=>b?resolve(b):reject(new Error('Could not create the RECODE main flyer.')),'image/png');}catch{reject(new Error('The RECODE main flyer could not be processed.'));}});
}
