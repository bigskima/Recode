export type RecodeFlyerPartner={name:string;logoUrl?:string|null;sponsorTier?:string};
type RecodeFlyerOptions={fullName:string;venue?:string;startsAt?:string;photo?:Blob|null;partners?:RecodeFlyerPartner[]};
function roundedRect(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number){ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();}
function fitFlyerText(ctx:CanvasRenderingContext2D,text:string,x:number,y:number,width:number,size:number,min=14){let n=size;while(n>min){ctx.font=`800 ${n}px Manrope,Arial,sans-serif`;if(ctx.measureText(text).width<=width)break;n--;}ctx.fillText(text,x,y,width);}
function loadFlyerImage(url:string):Promise<HTMLImageElement|null>{return new Promise(resolve=>{const image=new Image();image.crossOrigin='anonymous';image.onload=()=>resolve(image);image.onerror=()=>resolve(null);image.src=url;});}
export async function createRecodeFlyerBlob({fullName,venue='Mass Comm Department, Hall 2, UNIZIK, Awka',startsAt='2026-12-11T15:00:00+01:00',photo=null,partners=[]}:RecodeFlyerOptions):Promise<Blob>{
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas is not available in this browser.');
 const ink='#101511',deep='#202820',orange='#ef7136',bright='#ff9a61',paper='#fff8ef',muted='#c9c4ba';
 const start=new Date(startsAt),end=new Date(start);end.setDate(end.getDate()+2);
 const day=(d:Date)=>new Intl.DateTimeFormat('en-NG',{day:'2-digit',timeZone:'Africa/Lagos'}).format(d);
 const monthYear=new Intl.DateTimeFormat('en-NG',{month:'short',year:'numeric',timeZone:'Africa/Lagos'}).format(start).toUpperCase();
 const dateLabel=day(start)+' — '+day(end)+' '+monthYear;
 ctx.fillStyle=ink;ctx.fillRect(0,0,1080,1350);
 const glow=ctx.createRadialGradient(850,405,24,820,410,760);glow.addColorStop(0,'rgba(239,113,54,.34)');glow.addColorStop(.56,'rgba(239,113,54,.09)');glow.addColorStop(1,'rgba(16,21,17,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,1080,1100);
 ctx.save();ctx.strokeStyle='rgba(255,248,239,.045)';ctx.lineWidth=1;for(let x=30;x<1080;x+=54){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1350);ctx.stroke();}for(let y=30;y<1350;y+=54){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1080,y);ctx.stroke();}ctx.restore();
 ctx.strokeStyle='rgba(239,113,54,.7)';ctx.lineWidth=2;roundedRect(ctx,27,27,1026,1296,25);ctx.stroke();ctx.fillStyle=orange;ctx.fillRect(27,27,8,1296);
 roundedRect(ctx,72,65,66,66,18);ctx.fillStyle=orange;ctx.fill();ctx.fillStyle=ink;ctx.font='900 48px Manrope,Arial,sans-serif';ctx.fillText('R',88,116);
 ctx.fillStyle=paper;ctx.font='900 38px Manrope,Arial,sans-serif';ctx.fillText('RECODE',160,100);ctx.fillStyle=bright;ctx.font='800 20px Manrope,Arial,sans-serif';ctx.fillText('1.0',326,100);
 ctx.fillStyle=muted;ctx.font='700 13px Manrope,Arial,sans-serif';ctx.fillText('LIFE OF FAITH CAMPUS FELLOWSHIP',162,127);
 ctx.textAlign='right';ctx.fillStyle=bright;ctx.font='800 14px Manrope,Arial,sans-serif';ctx.fillText('UNIZIK  /  AWKA',1000,99);ctx.textAlign='left';
 ctx.strokeStyle='rgba(255,248,239,.2)';ctx.beginPath();ctx.moveTo(72,164);ctx.lineTo(1000,164);ctx.stroke();
 roundedRect(ctx,75,202,385,48,24);ctx.fillStyle='rgba(239,113,54,.14)';ctx.fill();ctx.strokeStyle='rgba(239,113,54,.66)';ctx.stroke();ctx.fillStyle=bright;ctx.font='800 15px Manrope,Arial,sans-serif';fitFlyerText(ctx,dateLabel,96,232,343,15,11);
 ctx.fillStyle=muted;ctx.font='800 15px Manrope,Arial,sans-serif';ctx.fillText('THREE DAYS  ·  REAL SKILLS  ·  ALL FREE',78,300);
 const px=700,py=264,pw=300,ph=520;ctx.save();roundedRect(ctx,px,py,pw,ph,25);ctx.clip();
 if(photo){try{const bitmap=await createImageBitmap(photo),scale=Math.max(pw/bitmap.width,ph/bitmap.height),sw=pw/scale,sh=ph/scale;ctx.drawImage(bitmap,(bitmap.width-sw)/2,(bitmap.height-sh)/2,sw,sh,px,py,pw,ph);bitmap.close();}catch{ctx.fillStyle=deep;ctx.fillRect(px,py,pw,ph);}}
 else{const pg=ctx.createRadialGradient(px+155,py+190,12,px+155,py+250,370);pg.addColorStop(0,'rgba(255,154,97,.72)');pg.addColorStop(1,'rgba(239,113,54,.04)');ctx.fillStyle=pg;ctx.fillRect(px,py,pw,ph);ctx.strokeStyle='rgba(255,248,239,.22)';ctx.lineWidth=2;for(let i=0;i<7;i++){ctx.beginPath();ctx.arc(px+150,py+240,45+i*33,0,Math.PI*2);ctx.stroke();}ctx.fillStyle='rgba(255,248,239,.19)';ctx.font='900 340px Manrope,Arial,sans-serif';ctx.fillText('R',px+42,py+382);}
 const shade=ctx.createLinearGradient(0,py+ph-150,0,py+ph);shade.addColorStop(0,'rgba(16,21,17,0)');shade.addColorStop(1,'rgba(16,21,17,.93)');ctx.fillStyle=shade;ctx.fillRect(px,py+ph-150,pw,150);ctx.restore();
 ctx.strokeStyle=orange;ctx.lineWidth=5;roundedRect(ctx,px,py,pw,ph,25);ctx.stroke();ctx.fillStyle=paper;ctx.font='800 12px Manrope,Arial,sans-serif';ctx.fillText('RECODE 1.0 PARTICIPANT',px+20,py+ph-25);
 ctx.fillStyle=paper;ctx.font='900 104px Manrope,Arial,sans-serif';ctx.fillText('COUNT',76,428);ctx.fillText('ME',76,542);
 ctx.fillStyle=orange;ctx.font='900 184px Manrope,Arial,sans-serif';ctx.fillText('IN.',70,722);
 ctx.fillStyle=muted;ctx.font='800 14px Manrope,Arial,sans-serif';ctx.fillText('I’M SHOWING UP FOR WHAT’S NEXT.',84,765);
 fitFlyerText(ctx,(fullName||'RECODE PARTICIPANT').trim().toUpperCase(),82,862,900,32,20);ctx.fillStyle=bright;ctx.font='800 12px Manrope,Arial,sans-serif';ctx.fillText('THIS IS MY RECODE MOMENT',85,891);
 roundedRect(ctx,72,929,936,184,21);const details=ctx.createLinearGradient(72,929,1008,1113);details.addColorStop(0,'#29332b');details.addColorStop(1,'#19211b');ctx.fillStyle=details;ctx.fill();ctx.strokeStyle='rgba(255,248,239,.17)';ctx.stroke();
 ctx.fillStyle=bright;ctx.font='800 14px Manrope,Arial,sans-serif';fitFlyerText(ctx,dateLabel,104,974,850,14,12);
 ctx.fillStyle=paper;ctx.font='900 36px Manrope,Arial,sans-serif';ctx.fillText('THREE DAYS. ALL FREE.',104,1031);
 ctx.fillStyle=muted;ctx.font='700 16px Manrope,Arial,sans-serif';fitFlyerText(ctx,venue.toUpperCase(),104,1078,850,16,12);
 const approved=(partners||[]).filter(p=>p.name).slice(0,3);
 if(approved.length){ctx.fillStyle=muted;ctx.font='800 11px Manrope,Arial,sans-serif';ctx.fillText('WITH SUPPORT FROM',82,1158);const gap=18,w=approved.length===1?300:approved.length===2?260:225,total=approved.length*w+(approved.length-1)*gap;let x=1000-total;
  for(const partner of approved){roundedRect(ctx,x,1173,w,78,13);ctx.fillStyle='#fffaf3';ctx.fill();ctx.strokeStyle='rgba(239,113,54,.6)';ctx.stroke();const logo=partner.logoUrl?await loadFlyerImage(partner.logoUrl):null;
   if(logo){const scale=Math.min((w-26)/logo.width,50/logo.height),iw=logo.width*scale,ih=logo.height*scale;ctx.drawImage(logo,x+(w-iw)/2,1187+(50-ih)/2,iw,ih);}
   else{ctx.fillStyle='#20251f';ctx.textAlign='center';fitFlyerText(ctx,partner.name,x+12,1222,w-24,14,10);ctx.textAlign='left';}x+=w+gap;
  }
 }else{ctx.fillStyle=muted;ctx.font='800 11px Manrope,Arial,sans-serif';ctx.fillText('HOSTED BY LIFE OF FAITH CAMPUS FELLOWSHIP  ·  UNIZIK',82,1205);}
 ctx.strokeStyle='rgba(255,248,239,.2)';ctx.beginPath();ctx.moveTo(76,1280);ctx.lineTo(1004,1280);ctx.stroke();ctx.fillStyle=paper;ctx.font='900 18px Manrope,Arial,sans-serif';ctx.fillText('LEARN IT.  CREATE IT.  RECODE IT.',82,1310);ctx.textAlign='right';ctx.fillStyle=bright;ctx.font='900 14px Manrope,Arial,sans-serif';ctx.fillText('COUNT ME IN  →',1000,1310);ctx.textAlign='left';
 return await new Promise<Blob>((resolve,reject)=>{try{canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Could not create the RECODE flyer image.')),'image/png');}catch{reject(new Error('A flyer image could not be processed. Please try again.'));}});
}