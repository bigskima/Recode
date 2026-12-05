export type RecodeFlyerPartner = { name: string; logoUrl?: string | null; sponsorTier?: string };
type FlyerOptions = { venue?: string; startsAt?: string; shareUrl?: string; skills?: string[]; partners?: RecodeFlyerPartner[] };
type ParticipantFlyerOptions = FlyerOptions & { fullName: string; photo?: Blob | null };

const C = { orange:'#f15a24', deepOrange:'#b93619', amber:'#ff8248', charcoal:'#151915', paper:'#fff8ef', muted:'#d9cec2', ink:'#151915', softInk:'#5d554d' };
const DEFAULT_SKILLS = ['AI Video Creation','Smartphone Graphic Design','Social Media Ads','Content Creation & Video Editing','Smartphone Web Development'];

function roundRect(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number){
 ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
}
function fillRoundRect(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number,color:string){roundRect(ctx,x,y,w,h,r);ctx.fillStyle=color;ctx.fill();}
function fitText(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,maxWidth:number,size:number,minSize=12,color=C.paper,weight=800,align:CanvasTextAlign='left'){
 let n=size;ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillStyle=color;ctx.font=weight+' '+n+'px Manrope, Arial, sans-serif';
 while(n>minSize&&ctx.measureText(value).width>maxWidth){n-=1;ctx.font=weight+' '+n+'px Manrope, Arial, sans-serif';}
 ctx.fillText(value,x,y,maxWidth);
}
function wrapText(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,maxWidth:number,lineHeight:number,maxLines:number,color:string,size:number,weight=700){
 ctx.fillStyle=color;ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.font=weight+' '+size+'px Manrope, Arial, sans-serif';
 const words=value.trim().split(/\\s+/).filter(Boolean);let line='';let lineNumber=0;
 for(const word of words){const next=line?line+' '+word:word;if(ctx.measureText(next).width>maxWidth&&line){ctx.fillText(line,x,y+lineNumber*lineHeight);lineNumber+=1;line=word;if(lineNumber>=maxLines-1)break;}else line=next;}
 if(line&&lineNumber<maxLines){if(lineNumber===maxLines-1&&words.length>0){while(ctx.measureText(line+'…').width>maxWidth&&line.length>4)line=line.slice(0,-1);ctx.fillText(line+'…',x,y+lineNumber*lineHeight);}else ctx.fillText(line,x,y+lineNumber*lineHeight);}
}
function imageFrom(url:string):Promise<HTMLImageElement|null>{return new Promise(resolve=>{const image=new Image();image.crossOrigin='anonymous';image.onload=()=>resolve(image);image.onerror=()=>resolve(null);image.src=url;});}
function drawCover(ctx:CanvasRenderingContext2D,image:CanvasImageSource,iw:number,ih:number,x:number,y:number,w:number,h:number){const scale=Math.max(w/iw,h/ih),sw=w/scale,sh=h/scale;ctx.drawImage(image,(iw-sw)/2,(ih-sh)/2,sw,sh,x,y,w,h);}
async function drawPhoto(ctx:CanvasRenderingContext2D,photo:Blob,x:number,y:number,w:number,h:number){
 try{const bitmap=await createImageBitmap(photo);drawCover(ctx,bitmap,bitmap.width,bitmap.height,x,y,w,h);bitmap.close();}
 catch{const url=URL.createObjectURL(photo);try{const image=await imageFrom(url);if(!image)throw new Error('The profile photo could not be opened.');drawCover(ctx,image,image.naturalWidth,image.naturalHeight,x,y,w,h);}finally{URL.revokeObjectURL(url);}}
}
function flyerSkills(skills:string[]){const labels:Record<string,string>={'Smartphone Graphic Design':'Mobile Graphic Design','Content Creation & Video Editing':'Content & Video Editing','Smartphone Web Development':'Mobile Web Development'};return (skills.length?skills:DEFAULT_SKILLS).slice(0,5).map(skill=>labels[skill]||skill);}
function eventDates(startsAt:string){const start=new Date(startsAt),end=new Date(start);end.setDate(end.getDate()+2);const day=(date:Date)=>new Intl.DateTimeFormat('en-NG',{day:'2-digit',timeZone:'Africa/Lagos'}).format(date);const month=new Intl.DateTimeFormat('en-NG',{month:'long',year:'numeric',timeZone:'Africa/Lagos'}).format(start).toUpperCase();return day(start)+'–'+day(end)+' '+month;}
async function drawHostHeader(ctx:CanvasRenderingContext2D,logo:HTMLImageElement|null){
 fillRoundRect(ctx,58,52,964,112,20,C.paper);fillRoundRect(ctx,78,66,84,84,18,C.charcoal);
 if(logo){const scale=Math.min(74/logo.naturalWidth,74/logo.naturalHeight),w=logo.naturalWidth*scale,h=logo.naturalHeight*scale;ctx.drawImage(logo,83+(74-w)/2,71+(74-h)/2,w,h);}
 ctx.textAlign='left';ctx.fillStyle=C.ink;ctx.font='900 20px Manrope, Arial, sans-serif';ctx.fillText('LIFE OF FAITH',181,101);
 ctx.fillStyle=C.softInk;ctx.font='800 11px Manrope, Arial, sans-serif';ctx.fillText('CAMPUS FELLOWSHIP · UNIZIK',182,126);
 ctx.textAlign='right';ctx.fillStyle=C.ink;ctx.font='900 30px Manrope, Arial, sans-serif';ctx.fillText('RECODE',992,101);
 ctx.fillStyle=C.deepOrange;ctx.font='900 12px Manrope, Arial, sans-serif';ctx.fillText('1.0 / 2026',992,127);ctx.textAlign='left';
}
function drawCanvasFrame(ctx:CanvasRenderingContext2D){
 const bg=ctx.createLinearGradient(0,0,1080,1350);bg.addColorStop(0,'#e65b2b');bg.addColorStop(.54,C.orange);bg.addColorStop(1,C.deepOrange);ctx.fillStyle=bg;ctx.fillRect(0,0,1080,1350);
 ctx.save();ctx.globalAlpha=.13;ctx.strokeStyle=C.paper;ctx.lineWidth=2;for(let n=0;n<7;n++){ctx.beginPath();ctx.arc(1030,170,90+n*70,0,Math.PI*2);ctx.stroke();}ctx.restore();
 roundRect(ctx,24,24,1032,1302,28);ctx.strokeStyle='rgba(255,248,239,.72)';ctx.lineWidth=2;ctx.stroke();
}
function drawSkillGrid(ctx:CanvasRenderingContext2D,skills:string[],x:number,y:number,width:number){
 const gapX=18,gapY=13,cardWidth=(width-gapX)/2,cardHeight=48;
 skills.forEach((skill,index)=>{const col=index%2,row=Math.floor(index/2),left=x+col*(cardWidth+gapX),top=y+row*(cardHeight+gapY);fillRoundRect(ctx,left,top,cardWidth,cardHeight,12,C.charcoal);ctx.beginPath();ctx.arc(left+20,top+cardHeight/2,6,0,Math.PI*2);ctx.fillStyle=C.amber;ctx.fill();fitText(ctx,skill,left+37,top+30,cardWidth-51,16,11,C.paper,800);});
}
async function drawPartners(ctx:CanvasRenderingContext2D,partners:RecodeFlyerPartner[],y:number){
 const approved=partners.filter(p=>p.name).slice(0,3);if(!approved.length)return;
 ctx.fillStyle=C.muted;ctx.font='800 9px Manrope, Arial, sans-serif';ctx.textAlign='left';ctx.fillText('WITH SUPPORT FROM',88,y);let x=88;
 for(const partner of approved){const size=36;ctx.save();ctx.beginPath();ctx.arc(x+size/2,y+28,size/2,0,Math.PI*2);ctx.fillStyle=C.paper;ctx.fill();ctx.clip();const image=partner.logoUrl?await imageFrom(partner.logoUrl):null;
  if(image){const scale=Math.min((size-8)/image.naturalWidth,(size-8)/image.naturalHeight),w=image.naturalWidth*scale,h=image.naturalHeight*scale;ctx.drawImage(image,x+(size-w)/2,y+28-h/2,w,h);}
  else{ctx.fillStyle=C.ink;ctx.font='900 12px Manrope, Arial, sans-serif';ctx.textAlign='center';ctx.fillText(partner.name.slice(0,2).toUpperCase(),x+size/2,y+32);}
  ctx.restore();ctx.strokeStyle=C.paper;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x+size/2,y+28,size/2,0,Math.PI*2);ctx.stroke();x+=size+14;
 }
}
async function canvasBlob(canvas:HTMLCanvasElement,message:string){return new Promise<Blob>((resolve,reject)=>{try{canvas.toBlob(blob=>blob?resolve(blob):reject(new Error(message)),'image/png');}catch{reject(new Error(message));}});}

export async function createRecodeFlyerBlob({fullName,venue='Mass Comm Department, Hall 2, UNIZIK, Awka',startsAt='2026-12-11T15:00:00+01:00',photo=null,partners=[],shareUrl=window.location.origin,skills=[]}:ParticipantFlyerOptions):Promise<Blob>{
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Your flyer could not be prepared.');
 const logo=await imageFrom('/cot-family-logo.png'),labels=flyerSkills(skills),dates=eventDates(startsAt);drawCanvasFrame(ctx);await drawHostHeader(ctx,logo);
 fillRoundRect(ctx,58,190,964,488,26,C.charcoal);fillRoundRect(ctx,58,190,14,488,7,C.paper);
 fillRoundRect(ctx,92,220,250,40,20,C.paper);fitText(ctx,'MY RECODE MOMENT',111,246,212,12,11,C.ink,900);
 ctx.fillStyle=C.paper;ctx.font='900 104px Manrope, Arial, sans-serif';ctx.textAlign='left';ctx.fillText('I WILL',92,390);ctx.fillText('ATTEND',92,500);
 ctx.fillStyle=C.amber;ctx.font='900 52px Manrope, Arial, sans-serif';ctx.fillText('RECODE 1.0',96,568);
 ctx.fillStyle=C.muted;ctx.font='800 14px Manrope, Arial, sans-serif';ctx.fillText('LEARN IT. CREATE IT. RECODE IT.',99,610);
 const photoX=704,photoY=230,photoW=278,photoH=376;ctx.save();roundRect(ctx,photoX,photoY,photoW,photoH,20);ctx.clip();ctx.fillStyle=C.orange;ctx.fillRect(photoX,photoY,photoW,photoH);
 if(photo)await drawPhoto(ctx,photo,photoX,photoY,photoW,photoH);else{const glow=ctx.createRadialGradient(photoX+140,photoY+110,8,photoX+140,photoY+180,240);glow.addColorStop(0,'#ffb18a');glow.addColorStop(1,C.deepOrange);ctx.fillStyle=glow;ctx.fillRect(photoX,photoY,photoW,photoH);ctx.strokeStyle='rgba(255,248,239,.58)';ctx.lineWidth=2;for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(photoX+139,photoY+180,42+i*32,0,Math.PI*2);ctx.stroke();}ctx.fillStyle=C.paper;ctx.font='900 220px Manrope, Arial, sans-serif';ctx.textAlign='center';ctx.fillText('R',photoX+139,photoY+264);}
 const shade=ctx.createLinearGradient(0,photoY+photoH-70,0,photoY+photoH);shade.addColorStop(0,'rgba(0,0,0,0)');shade.addColorStop(1,'rgba(0,0,0,.7)');ctx.fillStyle=shade;ctx.fillRect(photoX,photoY+photoH-70,photoW,70);ctx.restore();
 roundRect(ctx,photoX,photoY,photoW,photoH,20);ctx.strokeStyle=C.paper;ctx.lineWidth=7;ctx.stroke();
 fillRoundRect(ctx,92,620,890,56,13,C.paper);ctx.fillStyle=C.deepOrange;ctx.font='900 10px Manrope, Arial, sans-serif';ctx.fillText('THIS IS',112,642);fitText(ctx,(fullName||'RECODE PARTICIPANT').trim().toUpperCase(),112,665,842,22,13,C.ink,900);
 fillRoundRect(ctx,58,704,964,276,22,C.paper);ctx.fillStyle=C.ink;ctx.font='900 15px Manrope, Arial, sans-serif';ctx.fillText("SKILLS I'LL EXPLORE",88,745);ctx.fillStyle=C.deepOrange;ctx.font='800 9px Manrope, Arial, sans-serif';ctx.fillText('PRACTICAL DIGITAL SKILLS',88,766);drawSkillGrid(ctx,labels,88,785,904);
 fillRoundRect(ctx,58,1004,964,302,22,C.charcoal);fillRoundRect(ctx,88,1028,190,34,17,C.orange);fitText(ctx,'SAVE THE DATES',107,1051,154,11,10,C.paper,900);
 fitText(ctx,dates,88,1110,880,34,23,C.paper,900);wrapText(ctx,venue.toUpperCase(),90,1145,850,21,2,C.muted,14,800);await drawPartners(ctx,partners,1202);
 fillRoundRect(ctx,88,1256,904,38,10,C.paper);fitText(ctx,shareUrl,540,1282,860,18,13,C.ink,900,'center');
 return canvasBlob(canvas,'Could not create your RECODE flyer image.');
}

export async function createRecodeMainFlyerBlob({venue='Mass Comm Department, Hall 2, UNIZIK, Awka',startsAt='2026-12-11T15:00:00+01:00',shareUrl=window.location.origin,skills=[],partners=[]}:FlyerOptions):Promise<Blob>{
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;const ctx=canvas.getContext('2d');if(!ctx)throw new Error('The RECODE flyer could not be prepared.');
 const logo=await imageFrom('/cot-family-logo.png'),labels=flyerSkills(skills),dates=eventDates(startsAt);drawCanvasFrame(ctx);await drawHostHeader(ctx,logo);
 fillRoundRect(ctx,58,190,964,405,26,C.charcoal);fillRoundRect(ctx,58,190,14,405,7,C.paper);fillRoundRect(ctx,92,220,276,40,20,C.paper);fitText(ctx,'11–13 DECEMBER 2026',111,246,238,12,11,C.ink,900);
 ctx.fillStyle=C.paper;ctx.font='900 98px Manrope, Arial, sans-serif';ctx.fillText('LEARN IT.',92,384);ctx.fillText('CREATE IT.',92,488);ctx.fillStyle=C.amber;ctx.font='900 70px Manrope, Arial, sans-serif';ctx.fillText('RECODE IT.',96,566);
 fillRoundRect(ctx,58,625,964,340,22,C.paper);ctx.fillStyle=C.ink;ctx.font='900 15px Manrope, Arial, sans-serif';ctx.fillText("SKILLS YOU'LL EXPLORE",88,670);ctx.fillStyle=C.deepOrange;ctx.font='800 9px Manrope, Arial, sans-serif';ctx.fillText('PRACTICAL DIGITAL SKILLS',88,691);drawSkillGrid(ctx,labels,88,710,904);
 fillRoundRect(ctx,58,994,964,312,22,C.charcoal);fillRoundRect(ctx,88,1018,280,36,18,C.orange);fitText(ctx,'FREE ENTRY · OPEN TO ALL',108,1042,242,11,10,C.paper,900);
 fitText(ctx,dates,88,1110,880,34,23,C.paper,900);wrapText(ctx,venue.toUpperCase(),90,1145,850,21,2,C.muted,14,800);await drawPartners(ctx,partners,1202);
 fillRoundRect(ctx,88,1256,904,38,10,C.paper);fitText(ctx,shareUrl,110,1282,860,18,13,C.ink,900,'center');
 return canvasBlob(canvas,'Could not create your RECODE main flyer image.');
}
