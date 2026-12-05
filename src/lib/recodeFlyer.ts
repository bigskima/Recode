export type RecodeFlyerPartner={name:string;logoUrl?:string|null;sponsorTier?:string};
type RecodeFlyerOptions={
 fullName:string;venue?:string;startsAt?:string;photo?:Blob|null;hostLogo?:Blob|null;
 partners?:RecodeFlyerPartner[];shareUrl?:string;skills?:string[];
};
const C={orange:'#f15a24',deep:'#a9361c',amber:'#ff9a61',ink:'#171717',panel:'#24201e',paper:'#fff8ef',muted:'#d9cec2'};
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
 rr(ctx,x,y,w,48,13);ctx.fillStyle='#171717';ctx.fill();ctx.strokeStyle='rgba(255,248,239,.22)';ctx.lineWidth=1;ctx.stroke();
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
 // Orange is the dominant brand field; black and white carry the typography and information.
 const bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#ff7138');bg.addColorStop(.56,'#f15a24');bg.addColorStop(1,'#d9431b');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 ctx.save();ctx.globalAlpha=.16;ctx.strokeStyle='#fff';ctx.lineWidth=3;
 for(let n=0;n<8;n++){ctx.beginPath();ctx.arc(1030,140,90+n*70,0,Math.PI*2);ctx.stroke();}
 ctx.restore();
 // Framed canvas and identity strip.
 rr(ctx,24,24,1032,1302,30);ctx.strokeStyle='rgba(255,255,255,.72)';ctx.lineWidth=3;ctx.stroke();
 rr(ctx,58,52,964,112,22);ctx.fillStyle='#fff';ctx.fill();
 rr(ctx,78,66,84,84,18);ctx.fillStyle='#fff';ctx.fill();if(logo)ctx.drawImage(logo,83,71,74,74);
 ctx.fillStyle='#171717';ctx.font='900 20px Manrope,Arial,sans-serif';ctx.fillText('LIFE OF FAITH',181,101);
 ctx.fillStyle='#4a403b';ctx.font='800 11px Manrope,Arial,sans-serif';ctx.fillText('CAMPUS FELLOWSHIP · UNIZIK',182,126);
 ctx.textAlign='right';ctx.fillStyle='#171717';ctx.font='900 30px Manrope,Arial,sans-serif';ctx.fillText('RECODE',992,101);
 ctx.fillStyle='#d94b1e';ctx.font='900 12px Manrope,Arial,sans-serif';ctx.fillText('1.0 / 2026',992,127);ctx.textAlign='left';
 // Dramatic participant hero: deep black slab over a bright orange field.
 rr(ctx,58,190,964,470,28);ctx.fillStyle='#171717';ctx.fill();
 rr(ctx,58,190,15,470,7);ctx.fillStyle='#fff';ctx.fill();
 rr(ctx,92,220,254,42,21);ctx.fillStyle='#fff';ctx.fill();
 ctx.fillStyle='#171717';ctx.font='900 12px Manrope,Arial,sans-serif';ctx.fillText('MY RECODE MOMENT',111,247);
 ctx.fillStyle='#fff';ctx.font='900 105px Manrope,Arial,sans-serif';ctx.fillText('I WILL',92,390);
 ctx.fillStyle='#fff';ctx.font='900 105px Manrope,Arial,sans-serif';ctx.fillText('ATTEND',92,500);
 ctx.fillStyle='#ff7138';ctx.font='900 54px Manrope,Arial,sans-serif';ctx.fillText('RECODE 1.0',96,572);
 ctx.fillStyle='#f5f0eb';ctx.font='800 15px Manrope,Arial,sans-serif';ctx.fillText('LEARN IT. CREATE IT. RECODE IT.',99,610);
 // Portrait sits in a bold white frame with an orange identity field when no photo exists.
 const px=704,py=230,pw=278,ph=376;
 ctx.save();rr(ctx,px,py,pw,ph,22);ctx.clip();ctx.fillStyle='#f15a24';ctx.fillRect(px,py,pw,ph);
 if(photo)await drawPhotoCover(ctx,photo,px,py,pw,ph);
 else{
  const pg=ctx.createRadialGradient(px+140,py+120,8,px+140,py+190,260);pg.addColorStop(0,'#ffb18a');pg.addColorStop(1,'#e64d20');ctx.fillStyle=pg;ctx.fillRect(px,py,pw,ph);
  ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=2;for(let i=0;i<6;i++){ctx.beginPath();ctx.arc(px+139,py+180,42+i*31,0,Math.PI*2);ctx.stroke();}
  ctx.fillStyle='#fff';ctx.font='900 230px Manrope,Arial,sans-serif';ctx.textAlign='center';ctx.fillText('R',px+139,py+270);ctx.textAlign='left';
 }
 const shade=ctx.createLinearGradient(0,py+ph-90,0,py+ph);shade.addColorStop(0,'rgba(0,0,0,0)');shade.addColorStop(1,'rgba(0,0,0,.78)');ctx.fillStyle=shade;ctx.fillRect(px,py+ph-90,pw,90);ctx.restore();
 ctx.strokeStyle='#fff';ctx.lineWidth=8;rr(ctx,px,py,pw,ph,22);ctx.stroke();
 ctx.fillStyle='#fff';ctx.font='900 11px Manrope,Arial,sans-serif';ctx.fillText('RECODE 1.0 · PARTICIPANT',px+17,py+ph-22);
 // Name bar.
 rr(ctx,92,620,890,56,14);ctx.fillStyle='#fff';ctx.fill();
 ctx.fillStyle='#d94b1e';ctx.font='900 10px Manrope,Arial,sans-serif';ctx.fillText('THIS IS',112,642);
 fit(ctx,(fullName||'RECODE PARTICIPANT').trim().toUpperCase(),112,664,842,21,13,'#171717',900);
 // Skills on white: strong black labels, orange markers.
 rr(ctx,58,704,964,276,24);ctx.fillStyle='#fff';ctx.fill();
 ctx.fillStyle='#171717';ctx.font='900 16px Manrope,Arial,sans-serif';ctx.fillText("SKILLS YOU'LL EXPLORE",88,748);
 ctx.fillStyle='#d94b1e';ctx.font='800 10px Manrope,Arial,sans-serif';ctx.fillText('PRACTICAL DIGITAL SKILLS',88,768);
 const positions=[[88,792],[550,792],[88,852],[550,852],[88,912]];
 selectedSkills.forEach((skill,index)=>{
  const x=positions[index][0],y=positions[index][1],w=430;
  rr(ctx,x,y,w,48,13);ctx.fillStyle='#171717';ctx.fill();
  ctx.beginPath();ctx.arc(x+22,y+24,7,0,Math.PI*2);ctx.fillStyle='#ff7138';ctx.fill();
  fit(ctx,skill,x+42,y+30,w-58,17,12,'#fff',800);
 });
 // Event details, partner marks and strong share URL.
 rr(ctx,58,1004,964,302,24);ctx.fillStyle='#171717';ctx.fill();
 rr(ctx,88,1028,190,34,17);ctx.fillStyle='#f15a24';ctx.fill();
 ctx.fillStyle='#fff';ctx.font='900 11px Manrope,Arial,sans-serif';ctx.fillText('SAVE THE DATES',107,1051);
 fit(ctx,dates,88,1110,880,38,24,'#fff',900);
 wrap(ctx,venue.toUpperCase(),90,1150,850,22,'#f4eee8',16,800);
 const approved=(partners||[]).filter(p=>p.name).slice(0,3);
 if(approved.length){
  ctx.fillStyle='#ffb18a';ctx.font='900 9px Manrope,Arial,sans-serif';ctx.fillText('WITH SUPPORT FROM',88,1210);
  const d=42,g=16;let x=88;
  for(const partner of approved){ctx.save();ctx.beginPath();ctx.arc(x+d/2,1240,d/2,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();ctx.clip();const im=partner.logoUrl?await imageFrom(partner.logoUrl):null;
   if(im){const scale=Math.min((d-10)/im.width,(d-10)/im.height),w=im.width*scale,h=im.height*scale;ctx.drawImage(im,x+(d-w)/2,1240-h/2,w,h);}
   else{ctx.fillStyle='#171717';ctx.font='900 15px Manrope,Arial,sans-serif';ctx.textAlign='center';ctx.fillText(partner.name.slice(0,2).toUpperCase(),x+d/2,1245);ctx.textAlign='left';}
   ctx.restore();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x+d/2,1240,d/2,0,Math.PI*2);ctx.stroke();x+=d+g;
  }
 }
 rr(ctx,88,1260,904,38,11);ctx.fillStyle='#fff';ctx.fill();
 ctx.fillStyle='#171717';ctx.font='900 18px Manrope,Arial,sans-serif';ctx.textAlign='center';fit(ctx,shareUrl,110,1286,860,18,13,'#171717',900);ctx.textAlign='left';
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
 const bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#ff7138');bg.addColorStop(.58,'#f15a24');bg.addColorStop(1,'#d9431b');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 ctx.save();ctx.globalAlpha=.15;ctx.strokeStyle='#fff';ctx.lineWidth=3;for(let n=0;n<8;n++){ctx.beginPath();ctx.arc(1040,160,90+n*68,0,Math.PI*2);ctx.stroke();}ctx.restore();
 rr(ctx,24,24,1032,1302,30);ctx.strokeStyle='rgba(255,255,255,.72)';ctx.lineWidth=3;ctx.stroke();
 rr(ctx,58,52,964,112,22);ctx.fillStyle='#fff';ctx.fill();
 rr(ctx,78,66,84,84,18);ctx.fillStyle='#fff';ctx.fill();if(logo)ctx.drawImage(logo,83,71,74,74);
 ctx.fillStyle='#171717';ctx.font='900 20px Manrope,Arial,sans-serif';ctx.fillText('LIFE OF FAITH',181,101);
 ctx.fillStyle='#4a403b';ctx.font='800 11px Manrope,Arial,sans-serif';ctx.fillText('CAMPUS FELLOWSHIP · UNIZIK',182,126);
 ctx.textAlign='right';ctx.fillStyle='#171717';ctx.font='900 30px Manrope,Arial,sans-serif';ctx.fillText('RECODE',992,101);
 ctx.fillStyle='#d94b1e';ctx.font='900 12px Manrope,Arial,sans-serif';ctx.fillText('1.0 / 2026',992,127);ctx.textAlign='left';
 rr(ctx,58,190,964,405,28);ctx.fillStyle='#171717';ctx.fill();
 rr(ctx,58,190,15,405,7);ctx.fillStyle='#fff';ctx.fill();
 rr(ctx,92,222,276,42,21);ctx.fillStyle='#fff';ctx.fill();
 ctx.fillStyle='#171717';ctx.font='900 12px Manrope,Arial,sans-serif';ctx.fillText('11—13 DECEMBER 2026',112,249);
 ctx.fillStyle='#fff';ctx.font='900 108px Manrope,Arial,sans-serif';ctx.fillText('LEARN IT.',92,390);
 ctx.fillStyle='#fff';ctx.font='900 108px Manrope,Arial,sans-serif';ctx.fillText('CREATE IT.',92,500);
 ctx.fillStyle='#ff7138';ctx.font='900 66px Manrope,Arial,sans-serif';ctx.fillText('RECODE IT.',96,568);
 rr(ctx,58,625,964,340,24);ctx.fillStyle='#fff';ctx.fill();
 ctx.fillStyle='#171717';ctx.font='900 15px Manrope,Arial,sans-serif';ctx.fillText("SKILLS YOU'LL EXPLORE",88,671);
 ctx.fillStyle='#d94b1e';ctx.font='800 10px Manrope,Arial,sans-serif';ctx.fillText('PRACTICAL DIGITAL SKILLS',88,690);
 const positions=[[88,712],[550,712],[88,772],[550,772],[88,832]];
 selectedSkills.forEach((skill,index)=>drawSkill(ctx,skill,positions[index][0],positions[index][1],430));
 rr(ctx,58,994,964,312,24);ctx.fillStyle='#171717';ctx.fill();
 rr(ctx,88,1018,280,36,18);ctx.fillStyle='#f15a24';ctx.fill();
 ctx.fillStyle='#fff';ctx.font='900 11px Manrope,Arial,sans-serif';ctx.fillText('FREE · PRACTICAL · OPEN TO ALL',106,1042);
 fit(ctx,dates,88,1110,880,38,24,'#fff',900);
 wrap(ctx,venue.toUpperCase(),90,1150,850,22,'#f4eee8',16,800);
 rr(ctx,88,1225,904,58,13);ctx.fillStyle='#fff';ctx.fill();
 ctx.fillStyle='#171717';ctx.font='900 22px Manrope,Arial,sans-serif';fit(ctx,shareUrl,110,1262,860,22,14,'#171717',900);
 return await new Promise<Blob>((resolve,reject)=>{try{canvas.toBlob(b=>b?resolve(b):reject(new Error('Could not create the RECODE main flyer.')),'image/png');}catch{reject(new Error('The RECODE main flyer could not be processed.'));}});
}