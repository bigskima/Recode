export type RecodeFlyerPartner={name:string;logoUrl?:string|null;sponsorTier?:string};
type RecodeFlyerOptions={
 fullName:string;venue?:string;startsAt?:string;photo?:Blob|null;hostLogo?:Blob|null;
 partners?:RecodeFlyerPartner[];shareUrl?:string;skills?:string[];
};
const C={orange:'#f15a24',deep:'#b93619',amber:'#ff8248',ink:'#171714',ink2:'#24231f',paper:'#fff8ef',muted:'#ded4c8',soft:'#6a5d52'};
const DEFAULT_SKILLS=['AI Video Creation','Smartphone Graphic Design','Social Media Ads','Content Creation & Video Editing','Smartphone Web Development'];

function rr(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number){
 ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
}
function fillCard(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number,fill:string){
 rr(ctx,x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();
}
function fit(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,max:number,size:number,min=12,color=C.ink,weight=800,align:CanvasTextAlign='left'){
 let s=size;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.font=`${weight} ${s}px Manrope,Arial,sans-serif`;
 while(s>min&&ctx.measureText(value).width>max){s--;ctx.font=`${weight} ${s}px Manrope,Arial,sans-serif`;}
 ctx.fillText(value,x,y,max);
}
function wrap(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,max:number,lineHeight:number,maxLines:number,color:string,size:number,weight=700){
 ctx.fillStyle=color;ctx.font=\`${weight} ${size}px Manrope,Arial,sans-serif\`;ctx.textAlign='left';ctx.textBaseline='alphabetic';
 const words=value.trim().split(/\s+/).filter(Boolean);let line='',row=0,truncated=false;
 for(let i=0;i<words.length;i++){
  const next=line?line+' '+words[i]:words[i];
  if(ctx.measureText(next).width>max&&line){
   if(row===maxLines-1){truncated=true;break;}
   ctx.fillText(line,x,y+row*lineHeight);row++;line=words[i];
  }else line=next;
 }
 if(line&&row<maxLines){
  if(truncated){while(ctx.measureText(line+'…').width>max&&line.length>4)line=line.slice(0,-1);ctx.fillText(line+'…',x,y+row*lineHeight);}
  else ctx.fillText(line,x,y+row*lineHeight);
 }
}
function imageFrom(url:string):Promise<HTMLImageElement|null>{
 return new Promise(resolve=>{const image=new Image();image.crossOrigin='anonymous';image.onload=()=>resolve(image);image.onerror=()=>resolve(null);image.src=url;});
}
function cover(ctx:CanvasRenderingContext2D,img:CanvasImageSource,iw:number,ih:number,x:number,y:number,w:number,h:number){
 const scale=Math.max(w/iw,h/ih),sw=w/scale,sh=h/scale;ctx.drawImage(img,(iw-sw)/2,(ih-sh)/2,sw,sh,x,y,w,h);
}
async function drawPhoto(ctx:CanvasRenderingContext2D,photo:Blob,x:number,y:number,w:number,h:number){
 try{const bitmap=await createImageBitmap(photo);cover(ctx,bitmap,bitmap.width,bitmap.height,x,y,w,h);bitmap.close();}
 catch{const url=URL.createObjectURL(photo);try{const image=await imageFrom(url);if(!image)throw new Error('The participant photo could not be opened.');cover(ctx,image,image.naturalWidth,image.naturalHeight,x,y,w,h);}finally{URL.revokeObjectURL(url);}}
}
function eventDates(startsAt:string){
 const start=new Date(startsAt),end=new Date(start);end.setDate(end.getDate()+2);
 const day=(date:Date)=>new Intl.DateTimeFormat('en-NG',{day:'2-digit',timeZone:'Africa/Lagos'}).format(date);
 const month=new Intl.DateTimeFormat('en-NG',{month:'long',year:'numeric',timeZone:'Africa/Lagos'}).format(start).toUpperCase();
 return day(start)+'–'+day(end)+' '+month;
}
function drawSkillCard(ctx:CanvasRenderingContext2D,label:string,index:number,x:number,y:number,w:number){
 ctx.save();ctx.shadowColor='rgba(25,20,16,.13)';ctx.shadowBlur=12;ctx.shadowOffsetY=5;fillCard(ctx,x,y,w,78,14,C.ink);ctx.restore();
 fillCard(ctx,x+15,y+19,38,38,12,C.orange);
 ctx.fillStyle=C.paper;ctx.font='900 14px Manrope,Arial,sans-serif';ctx.textAlign='center';ctx.fillText(String(index+1).padStart(2,'0'),x+34,y+44);
 wrap(ctx,label,x+67,y+32,w-86,21,2,C.paper,15,800);
}
async function drawPartners(ctx:CanvasRenderingContext2D,partners:RecodeFlyerPartner[],y:number){
 const approved=(partners||[]).filter(p=>p.name).slice(0,3);
 if(!approved.length){ctx.fillStyle='rgba(255,248,239,.75)';ctx.font='800 10px Manrope,Arial,sans-serif';ctx.fillText('HOSTED BY LIFE OF FAITH CAMPUS FELLOWSHIP · UNIZIK',90,y+20);return;}
 ctx.fillStyle='rgba(255,248,239,.7)';ctx.font='800 9px Manrope,Arial,sans-serif';ctx.textAlign='left';ctx.fillText('WITH SUPPORT FROM',90,y);
 let x=90;
 for(const partner of approved){
  const d=42;ctx.save();ctx.beginPath();ctx.arc(x+d/2,y+31,d/2,0,Math.PI*2);ctx.fillStyle=C.paper;ctx.fill();ctx.clip();
  const image=partner.logoUrl?await imageFrom(partner.logoUrl):null;
  if(image){const scale=Math.min((d-8)/image.naturalWidth,(d-8)/image.naturalHeight),w=image.naturalWidth*scale,h=image.naturalHeight*scale;ctx.drawImage(image,x+(d-w)/2,y+31-h/2,w,h);}
  else{ctx.fillStyle=C.ink;ctx.font='900 15px Manrope,Arial,sans-serif';ctx.textAlign='center';ctx.fillText(partner.name.slice(0,2).toUpperCase(),x+d/2,y+36);}
  ctx.restore();ctx.strokeStyle='rgba(255,248,239,.85)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x+d/2,y+31,d/2,0,Math.PI*2);ctx.stroke();
  fit(ctx,partner.name.length>17?partner.name.slice(0,15)+'…':partner.name,x+52,y+35,170,10,8,C.paper,800);
  x+=230;
 }
}
async function toBlob(canvas:HTMLCanvasElement){
 return new Promise<Blob>((resolve,reject)=>{try{canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('The RECODE card could not be created.')),'image/png');}catch{reject(new Error('The RECODE card could not be created.'));}});
}

export async function createRecodeFlyerBlob({
 fullName,venue='Mass Comm Department, Hall 2, UNIZIK, Awka',
 startsAt='2026-12-11T15:00:00+01:00',photo=null,partners=[],shareUrl=window.location.origin,skills=[]
}:RecodeFlyerOptions):Promise<Blob>{
 const W=1080,H=1350,canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
 const ctx=canvas.getContext('2d');if(!ctx)throw new Error('The RECODE card could not be prepared.');
 const hostLogo=await imageFrom('/cot-family-logo.png'),dates=eventDates(startsAt);
 const learningAreas=(skills.length?skills:DEFAULT_SKILLS).filter(Boolean).slice(0,5);
 const background=ctx.createLinearGradient(0,0,W,H);background.addColorStop(0,'#b93619');background.addColorStop(.48,C.orange);background.addColorStop(1,'#ff9d59');ctx.fillStyle=background;ctx.fillRect(0,0,W,H);
 const glow=ctx.createRadialGradient(900,120,10,900,170,650);glow.addColorStop(0,'rgba(255,248,239,.4)');glow.addColorStop(1,'rgba(255,248,239,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,W,750);
 ctx.save();ctx.strokeStyle='rgba(255,248,239,.17)';ctx.lineWidth=2;for(let i=0;i<8;i++){ctx.beginPath();ctx.arc(1085,170,105+i*69,0,Math.PI*2);ctx.stroke();}ctx.restore();
 rr(ctx,22,22,1036,1306,30);ctx.strokeStyle='rgba(255,248,239,.83)';ctx.lineWidth=2.5;ctx.stroke();
 rr(ctx,31,31,1018,1288,23);ctx.strokeStyle='rgba(255,248,239,.23)';ctx.lineWidth=1;ctx.stroke();

 // Host identity and event mark.
 fillCard(ctx,62,54,82,82,20,C.paper);
 if(hostLogo){const scale=Math.min(70/hostLogo.naturalWidth,70/hostLogo.naturalHeight),w=hostLogo.naturalWidth*scale,h=hostLogo.naturalHeight*scale;ctx.drawImage(hostLogo,68+(70-w)/2,60+(70-h)/2,w,h);}
 ctx.fillStyle=C.paper;ctx.textAlign='left';ctx.font='900 18px Manrope,Arial,sans-serif';ctx.fillText('LIFE OF FAITH',160,91);
 ctx.fillStyle='rgba(255,248,239,.84)';ctx.font='800 10px Manrope,Arial,sans-serif';ctx.fillText('CAMPUS FELLOWSHIP · UNIZIK',161,114);
 ctx.textAlign='right';ctx.fillStyle=C.paper;ctx.font='900 29px Manrope,Arial,sans-serif';ctx.fillText('RECODE',1018,91);
 ctx.fillStyle='rgba(255,248,239,.86)';ctx.font='800 11px Manrope,Arial,sans-serif';ctx.fillText('1.0  /  2026',1018,115);ctx.textAlign='left';
 ctx.strokeStyle='rgba(255,248,239,.55)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(62,164);ctx.lineTo(1018,164);ctx.stroke();

 // Main premium card.
 ctx.save();ctx.shadowColor='rgba(25,18,12,.22)';ctx.shadowBlur=28;ctx.shadowOffsetY=14;fillCard(ctx,56,190,968,438,28,C.paper);ctx.restore();
 fillCard(ctx,90,222,240,38,19,'#f7e7d8');
 fit(ctx,'MY RECODE MOMENT',110,247,200,11,10,C.deep,900);
 ctx.fillStyle=C.ink;ctx.font='900 91px Manrope,Arial,sans-serif';ctx.textAlign='left';ctx.fillText('I WILL',88,384);ctx.fillText('ATTEND',88,478);
 ctx.fillStyle=C.orange;ctx.font='900 57px Manrope,Arial,sans-serif';ctx.fillText('RECODE 1.0',94,548);
 ctx.fillStyle=C.soft;ctx.font='800 12px Manrope,Arial,sans-serif';ctx.fillText('THREE DAYS OF PRACTICAL DIGITAL SKILLS',96,577);

 // Participant photo card with a clear double frame.
 const px=710,py=224,pw=260,ph=334;
 ctx.save();ctx.shadowColor='rgba(19,17,14,.25)';ctx.shadowBlur=20;ctx.shadowOffsetY=9;fillCard(ctx,px-10,py-10,pw+20,ph+20,25,C.paper);ctx.restore();
 ctx.save();rr(ctx,px,py,pw,ph,18);ctx.clip();
 if(photo)await drawPhoto(ctx,photo,px,py,pw,ph);
 else{const placeholder=ctx.createLinearGradient(px,py,px+pw,py+ph);placeholder.addColorStop(0,'#f9a16d');placeholder.addColorStop(1,C.deep);ctx.fillStyle=placeholder;ctx.fillRect(px,py,pw,ph);ctx.strokeStyle='rgba(255,248,239,.45)';for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(px+130,py+145,46+i*35,0,Math.PI*2);ctx.stroke();}ctx.fillStyle=C.paper;ctx.font='900 190px Manrope,Arial,sans-serif';ctx.textAlign='center';ctx.fillText('R',px+130,py+225);}
 const shade=ctx.createLinearGradient(0,py+ph-92,0,py+ph);shade.addColorStop(0,'rgba(23,23,20,0)');shade.addColorStop(1,'rgba(23,23,20,.82)');ctx.fillStyle=shade;ctx.fillRect(px,py+ph-92,pw,92);ctx.restore();
 rr(ctx,px,py,pw,ph,18);ctx.strokeStyle=C.orange;ctx.lineWidth=4;ctx.stroke();
 fillCard(ctx,px+14,py+ph-46,pw-28,32,9,C.ink);
 fit(ctx,'RECODE PARTICIPANT',px+26,py+ph-25,pw-52,10,9,C.paper,900);

 // Participant name plaque.
 fillCard(ctx,90,586,566,40,10,C.ink);
 ctx.fillStyle=C.amber;ctx.font='800 8px Manrope,Arial,sans-serif';ctx.fillText('THIS IS',108,602);
 fit(ctx,(fullName||'RECODE PARTICIPANT').trim().toUpperCase(),108,618,526,18,11,C.paper,900);

 // Five skill cards.
 ctx.save();ctx.shadowColor='rgba(25,18,12,.18)';ctx.shadowBlur=25;ctx.shadowOffsetY=10;fillCard(ctx,56,660,968,313,26,C.paper);ctx.restore();
 ctx.fillStyle=C.ink;ctx.font='900 25px Manrope,Arial,sans-serif';ctx.fillText("WHAT I'LL LEARN",88,706);
 ctx.fillStyle=C.deep;ctx.font='800 9px Manrope,Arial,sans-serif';ctx.fillText('FIVE PRACTICAL SKILL AREAS',90,729);
 const cardW=278,gap=20,firstX=90,secondRowX=239;
 learningAreas.forEach((skill,index)=>{
  const row=index<3?0:1,col=index<3?index:index-3;
  const x=(row===0?firstX:secondRowX)+col*(cardW+gap),y=row===0?750:843;
  drawSkillCard(ctx,skill,index,x,y,cardW);
 });

 // Date and venue card.
 fillCard(ctx,56,1002,968,295,24,C.ink);
 fillCard(ctx,88,1028,210,34,17,C.orange);fit(ctx,'SAVE THE DATES',108,1051,170,10,9,C.paper,900);
 fit(ctx,dates,88,1110,870,33,23,C.paper,900);
 wrap(ctx,venue.toUpperCase(),90,1150,870,20,2,C.muted,13,700);
 await drawPartners(ctx,partners,1204);
 fillCard(ctx,88,1252,904,34,9,C.paper);
 fit(ctx,shareUrl,540,1275,860,12,9,C.ink,900,'center');
 return toBlob(canvas);
}
