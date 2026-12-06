export type RecodeFlyerPartner={name:string;logoUrl?:string|null;sponsorTier?:string};
type RecodeFlyerOptions={
 fullName:string;
 venue?:string;
 startsAt?:string;
 photo?:Blob|null;
 hostLogo?:Blob|null;
 partners?:RecodeFlyerPartner[];
 shareUrl?:string;
 skills?:string[];
};

const C={
 orange:"#f15a24",
 deep:"#b93619",
 amber:"#ff8248",
 ink:"#171714",
 inkSoft:"#24231f",
 paper:"#fff8ef",
 paperSoft:"#f2e8dc",
 muted:"#ded4c8",
 soft:"#6a5d52"
};

const DEFAULT_SKILLS=[
 "AI Video Creation",
 "Smartphone Graphic Design",
 "Social Media Ads",
 "Content Creation & Video Editing",
 "Smartphone Web Development"
];

function rr(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number){
 ctx.beginPath();
 ctx.moveTo(x+r,y);
 ctx.lineTo(x+w-r,y);
 ctx.quadraticCurveTo(x+w,y,x+w,y+r);
 ctx.lineTo(x+w,y+h-r);
 ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
 ctx.lineTo(x+r,y+h);
 ctx.quadraticCurveTo(x,y+h,x,y+h-r);
 ctx.lineTo(x,y+r);
 ctx.quadraticCurveTo(x,y,x+r,y);
 ctx.closePath();
}

function fillCard(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number,fill:string){
 rr(ctx,x,y,w,h,r);
 ctx.fillStyle=fill;
 ctx.fill();
}

function fit(
 ctx:CanvasRenderingContext2D,
 value:string,
 x:number,
 y:number,
 maxWidth:number,
 fontSize:number,
 minSize=12,
 color=C.ink,
 weight=800,
 align:CanvasTextAlign="left"
){
 let size=fontSize;
 ctx.fillStyle=color;
 ctx.textAlign=align;
 ctx.textBaseline="alphabetic";
 ctx.font=weight+" "+size+"px Manrope,Arial,sans-serif";
 while(size>minSize&&ctx.measureText(value).width>maxWidth){
  size--;
  ctx.font=weight+" "+size+"px Manrope,Arial,sans-serif";
 }
 ctx.fillText(value,x,y,maxWidth);
}

function wrap(
 ctx:CanvasRenderingContext2D,
 value:string,
 x:number,
 y:number,
 maxWidth:number,
 lineHeight:number,
 maxLines:number,
 color:string,
 fontSize:number,
 weight=700
){
 ctx.fillStyle=color;
 ctx.font=weight+" "+fontSize+"px Manrope,Arial,sans-serif";
 ctx.textAlign="left";
 ctx.textBaseline="alphabetic";
 const words=value.trim().split(/\s+/).filter(Boolean);
 let line="";
 let row=0;
 let truncated=false;
 for(let i=0;i<words.length;i++){
  const next=line?line+" "+words[i]:words[i];
  if(ctx.measureText(next).width>maxWidth&&line){
   if(row===maxLines-1){
    truncated=true;
    break;
   }
   ctx.fillText(line,x,y+row*lineHeight);
   row++;
   line=words[i];
  }else{
   line=next;
  }
 }
 if(line&&row<maxLines){
  if(truncated){
   while(ctx.measureText(line+"…").width>maxWidth&&line.length>4){
    line=line.slice(0,-1);
   }
   ctx.fillText(line+"…",x,y+row*lineHeight);
  }else{
   ctx.fillText(line,x,y+row*lineHeight);
  }
 }
}

function imageFrom(url:string):Promise<HTMLImageElement|null>{
 return new Promise(resolve=>{
  const image=new Image();
  image.crossOrigin="anonymous";
  image.onload=()=>resolve(image);
  image.onerror=()=>resolve(null);
  image.src=url;
 });
}

function cover(
 ctx:CanvasRenderingContext2D,
 img:CanvasImageSource,
 imageWidth:number,
 imageHeight:number,
 x:number,
 y:number,
 width:number,
 height:number
){
 const scale=Math.max(width/imageWidth,height/imageHeight);
 const sourceWidth=width/scale;
 const sourceHeight=height/scale;
 ctx.drawImage(
  img,
  (imageWidth-sourceWidth)/2,
  (imageHeight-sourceHeight)/2,
  sourceWidth,
  sourceHeight,
  x,y,width,height
 );
}

async function drawPhoto(
 ctx:CanvasRenderingContext2D,
 photo:Blob,
 x:number,
 y:number,
 width:number,
 height:number
){
 try{
  const bitmap=await createImageBitmap(photo);
  cover(ctx,bitmap,bitmap.width,bitmap.height,x,y,width,height);
  bitmap.close();
 }catch{
  const objectUrl=URL.createObjectURL(photo);
  try{
   const image=await imageFrom(objectUrl);
   if(!image)throw new Error("The participant photo could not be opened.");
   cover(ctx,image,image.naturalWidth,image.naturalHeight,x,y,width,height);
  }finally{
   URL.revokeObjectURL(objectUrl);
  }
 }
}

function eventDates(startsAt:string){
 const start=new Date(startsAt);
 if(Number.isNaN(start.getTime()))return "11–13 DECEMBER 2026";
 const end=new Date(start);
 end.setDate(end.getDate()+2);
 const day=(date:Date)=>new Intl.DateTimeFormat("en-NG",{
  day:"2-digit",
  timeZone:"Africa/Lagos"
 }).format(date);
 const month=new Intl.DateTimeFormat("en-NG",{
  month:"long",
  year:"numeric",
  timeZone:"Africa/Lagos"
 }).format(start).toUpperCase();
 return day(start)+"–"+day(end)+" "+month;
}

function drawSkillCard(
 ctx:CanvasRenderingContext2D,
 label:string,
 index:number,
 x:number,
 y:number,
 width:number
){
 ctx.save();
 ctx.shadowColor="rgba(25,20,16,.10)";
 ctx.shadowBlur=12;
 ctx.shadowOffsetY=4;
 fillCard(ctx,x,y,width,66,14,C.paperSoft);
 ctx.restore();

 fillCard(ctx,x+13,y+13,40,40,12,C.orange);
 ctx.fillStyle=C.paper;
 ctx.font="900 14px Manrope,Arial,sans-serif";
 ctx.textAlign="center";
 ctx.textBaseline="alphabetic";
 ctx.fillText(String(index+1).padStart(2,"0"),x+33,y+39);

 wrap(ctx,label,x+67,y+28,width-83,18,2,C.ink,14,800);
}

async function drawPartners(
 ctx:CanvasRenderingContext2D,
 partners:RecodeFlyerPartner[],
 y:number
){
 const approved=(partners||[]).filter(partner=>partner.name&&partner.name.trim()).slice(0,3);
 if(!approved.length){
  fit(
   ctx,
   "HOSTED BY LIFE OF FAITH CAMPUS FELLOWSHIP · UNIZIK",
   100,y+20,850,10,9,C.muted,800
  );
  return;
 }

 ctx.fillStyle="rgba(255,248,239,.70)";
 ctx.font="800 9px Manrope,Arial,sans-serif";
 ctx.textAlign="left";
 ctx.fillText("WITH SUPPORT FROM",100,y);

 let x=100;
 for(const partner of approved){
  const diameter=34;
  const centerY=y+31;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x+diameter/2,centerY,diameter/2,0,Math.PI*2);
  ctx.fillStyle=C.paper;
  ctx.fill();
  ctx.clip();

  const image=partner.logoUrl?await imageFrom(partner.logoUrl):null;
  if(image){
   const scale=Math.min((diameter-7)/image.naturalWidth,(diameter-7)/image.naturalHeight);
   const width=image.naturalWidth*scale;
   const height=image.naturalHeight*scale;
   ctx.drawImage(image,x+(diameter-width)/2,centerY-height/2,width,height);
  }else{
   ctx.fillStyle=C.ink;
   ctx.font="900 12px Manrope,Arial,sans-serif";
   ctx.textAlign="center";
   ctx.fillText(partner.name.slice(0,2).toUpperCase(),x+diameter/2,centerY+4);
  }
  ctx.restore();

  ctx.strokeStyle="rgba(255,248,239,.72)";
  ctx.lineWidth=1;
  ctx.beginPath();
  ctx.arc(x+diameter/2,centerY,diameter/2,0,Math.PI*2);
  ctx.stroke();

  fit(
   ctx,
   partner.name.length>17?partner.name.slice(0,15)+"…":partner.name,
   x+44,y+35,160,10,8,C.paper,800
  );
  x+=225;
 }
}

async function toBlob(canvas:HTMLCanvasElement):Promise<Blob>{
 return new Promise((resolve,reject)=>{
  try{
   canvas.toBlob(blob=>{
    if(blob)resolve(blob);
    else reject(new Error("The RECODE flyer could not be created."));
   },"image/png");
  }catch{
   reject(new Error("The RECODE flyer could not be created."));
  }
 });
}

export async function createRecodeFlyerBlob({
 fullName,
 venue="Mass Comm Department, Hall 2, UNIZIK, Awka",
 startsAt="2026-12-11T15:00:00+01:00",
 photo=null,
 partners=[],
 shareUrl=window.location.origin,
 skills=[]
}:RecodeFlyerOptions):Promise<Blob>{
 const W=1080;
 const H=1350;
 const canvas=document.createElement("canvas");
 canvas.width=W;
 canvas.height=H;
 const ctx=canvas.getContext("2d");
 if(!ctx)throw new Error("The RECODE flyer could not be prepared.");

 const hostLogo=await imageFrom("/cot-family-logo.png");
 const dates=eventDates(startsAt);
 const learningAreas=(skills.length?skills:DEFAULT_SKILLS).filter(Boolean).slice(0,5);

 // Orange remains the dominant colour, with warm paper and charcoal contrast.
 const background=ctx.createLinearGradient(0,0,W,H);
 background.addColorStop(0,C.deep);
 background.addColorStop(.45,C.orange);
 background.addColorStop(1,"#ff9d62");
 ctx.fillStyle=background;
 ctx.fillRect(0,0,W,H);

 const upperGlow=ctx.createRadialGradient(880,80,8,880,120,620);
 upperGlow.addColorStop(0,"rgba(255,248,239,.34)");
 upperGlow.addColorStop(1,"rgba(255,248,239,0)");
 ctx.fillStyle=upperGlow;
 ctx.fillRect(420,0,660,700);

 const lowerGlow=ctx.createRadialGradient(120,1180,10,120,1180,450);
 lowerGlow.addColorStop(0,"rgba(120,28,12,.20)");
 lowerGlow.addColorStop(1,"rgba(120,28,12,0)");
 ctx.fillStyle=lowerGlow;
 ctx.fillRect(0,850,600,500);

 ctx.save();
 ctx.strokeStyle="rgba(255,248,239,.13)";
 ctx.lineWidth=2;
 for(let i=0;i<8;i++){
  ctx.beginPath();
  ctx.arc(1090,180,95+i*64,0,Math.PI*2);
  ctx.stroke();
 }
 ctx.restore();

 rr(ctx,22,22,1036,1306,30);
 ctx.strokeStyle="rgba(255,248,239,.84)";
 ctx.lineWidth=2.5;
 ctx.stroke();
 rr(ctx,31,31,1018,1288,23);
 ctx.strokeStyle="rgba(255,248,239,.22)";
 ctx.lineWidth=1;
 ctx.stroke();

 // Host and event identity.
 fillCard(ctx,62,52,88,88,20,C.paper);
 if(hostLogo){
  const scale=Math.min(74/hostLogo.naturalWidth,74/hostLogo.naturalHeight);
  const width=hostLogo.naturalWidth*scale;
  const height=hostLogo.naturalHeight*scale;
  ctx.drawImage(hostLogo,69+(74-width)/2,59+(74-height)/2,width,height);
 }else{
  ctx.fillStyle=C.orange;
  ctx.font="900 24px Manrope,Arial,sans-serif";
  ctx.textAlign="center";
  ctx.fillText("LF",106,106);
 }
 ctx.textAlign="left";
 fit(ctx,"LIFE OF FAITH",170,89,510,22,16,C.paper,900);
 fit(ctx,"CAMPUS FELLOWSHIP · UNIZIK",171,116,510,10,9,"rgba(255,248,239,.84)",800);

 ctx.textAlign="right";
 fit(ctx,"RECODE",1018,89,240,30,25,C.paper,900,"right");
 fit(ctx,"1.0  /  2026",1018,116,240,11,9,"rgba(255,248,239,.86)",800,"right");
 ctx.textAlign="left";

 ctx.strokeStyle="rgba(255,248,239,.50)";
 ctx.lineWidth=1;
 ctx.beginPath();
 ctx.moveTo(62,166);
 ctx.lineTo(1018,166);
 ctx.stroke();

 // Premium charcoal hero panel.
 ctx.save();
 ctx.shadowColor="rgba(51,20,10,.26)";
 ctx.shadowBlur=30;
 ctx.shadowOffsetY=14;
 fillCard(ctx,56,190,968,560,30,C.ink);
 ctx.restore();

 ctx.save();
 rr(ctx,56,190,968,560,30);
 ctx.clip();
 const heroGlow=ctx.createRadialGradient(850,430,20,850,430,420);
 heroGlow.addColorStop(0,"rgba(241,90,36,.31)");
 heroGlow.addColorStop(1,"rgba(241,90,36,0)");
 ctx.fillStyle=heroGlow;
 ctx.fillRect(500,190,524,560);

 const heroLine=ctx.createLinearGradient(56,190,1024,750);
 heroLine.addColorStop(0,"rgba(255,255,255,.045)");
 heroLine.addColorStop(1,"rgba(255,255,255,0)");
 ctx.fillStyle=heroLine;
 ctx.fillRect(56,190,968,560);
 ctx.restore();

 fillCard(ctx,94,228,260,38,19,"rgba(241,90,36,.18)");
 rr(ctx,94,228,260,38,19);
 ctx.strokeStyle="rgba(255,130,72,.58)";
 ctx.lineWidth=1;
 ctx.stroke();
 fit(ctx,"MY RECODE MOMENT",112,253,224,11,10,C.amber,900);

 fit(ctx,"I WILL",92,390,550,110,70,C.paper,900);
 fit(ctx,"ATTEND",88,495,575,108,66,C.orange,900);
 fit(ctx,"RECODE 1.0",96,553,545,34,29,C.paper,900);
 fit(ctx,"THREE DAYS  ·  REAL SKILLS  ·  ALL FREE",98,586,545,12,10,C.muted,800);

 // Participant portrait, framed as a premium editorial feature.
 const px=708;
 const py=246;
 const pw=254;
 const ph=354;
 ctx.save();
 ctx.shadowColor="rgba(0,0,0,.30)";
 ctx.shadowBlur=24;
 ctx.shadowOffsetY=10;
 fillCard(ctx,px-13,py-13,pw+26,ph+26,25,C.paper);
 ctx.restore();

 ctx.save();
 rr(ctx,px,py,pw,ph,17);
 ctx.clip();
 if(photo){
  await drawPhoto(ctx,photo,px,py,pw,ph);
 }else{
  const placeholder=ctx.createLinearGradient(px,py,px+pw,py+ph);
  placeholder.addColorStop(0,"#ffad78");
  placeholder.addColorStop(1,C.deep);
  ctx.fillStyle=placeholder;
  ctx.fillRect(px,py,pw,ph);
  ctx.strokeStyle="rgba(255,248,239,.42)";
  ctx.lineWidth=1;
  for(let i=0;i<6;i++){
   ctx.beginPath();
   ctx.arc(px+pw/2,py+ph*.42,42+i*34,0,Math.PI*2);
   ctx.stroke();
  }
  ctx.fillStyle=C.paper;
  ctx.font="900 180px Manrope,Arial,sans-serif";
  ctx.textAlign="center";
  ctx.fillText("R",px+pw/2,py+ph*.64);
 }
 const photoShade=ctx.createLinearGradient(0,py+ph-100,0,py+ph);
 photoShade.addColorStop(0,"rgba(23,23,20,0)");
 photoShade.addColorStop(1,"rgba(23,23,20,.78)");
 ctx.fillStyle=photoShade;
 ctx.fillRect(px,py+ph-100,pw,100);
 ctx.restore();

 rr(ctx,px,py,pw,ph,17);
 ctx.strokeStyle=C.orange;
 ctx.lineWidth=4;
 ctx.stroke();
 fillCard(ctx,px+14,py+ph-45,pw-28,30,8,C.ink);
 fit(ctx,"RECODE PARTICIPANT",px+27,py+ph-25,pw-54,10,9,C.paper,900);

 // Participant name is clear and separate from the headline.
 fillCard(ctx,94,632,548,78,14,"#292823");
 ctx.fillStyle=C.amber;
 ctx.font="800 9px Manrope,Arial,sans-serif";
 ctx.textAlign="left";
 ctx.fillText("THIS IS MY RECODE MOMENT",114,655);
 fit(ctx,(fullName||"RECODE PARTICIPANT").trim(),114,688,510,23,14,C.paper,900);

 // Learning areas in a clean cream panel.
 ctx.save();
 ctx.shadowColor="rgba(50,20,10,.18)";
 ctx.shadowBlur=24;
 ctx.shadowOffsetY=9;
 fillCard(ctx,56,778,968,258,25,C.paper);
 ctx.restore();

 fit(ctx,"WHAT I'M LEARNING",92,824,500,25,21,C.ink,900);
 fit(ctx,"FIVE PRACTICAL SKILL AREAS",94,847,460,9,8,C.deep,900);

 const cardWidth=278;
 const firstRowX=[92,401,710];
 learningAreas.forEach((skill,index)=>{
  const row=index<3?0:1;
  const column=index<3?index:index-3;
  const x=row===0?firstRowX[column]:[246,555][column];
  const y=row===0?870:954;
  drawSkillCard(ctx,skill,index,x,y,cardWidth);
 });

 // Dates and venue sit in a strong, legible footer panel.
 fillCard(ctx,56,1060,968,238,25,C.ink);
 fillCard(ctx,92,1087,190,32,16,C.orange);
 fit(ctx,"SAVE THE DATES",110,1108,154,10,9,C.paper,900);
 fit(ctx,dates,92,1160,884,34,24,C.paper,900);
 wrap(ctx,(venue||"UNIZIK, AWKA").toUpperCase(),94,1194,875,19,2,C.muted,12,700);
 await drawPartners(ctx,partners,1244);

 // The generated artwork includes one clean destination, separately from share text.
 ctx.strokeStyle="rgba(255,248,239,.32)";
 ctx.lineWidth=1;
 ctx.beginPath();
 ctx.moveTo(88,1310);
 ctx.lineTo(992,1310);
 ctx.stroke();
 fit(ctx,shareUrl,540,1330,860,11,9,C.paper,800,"center");

 return toBlob(canvas);
}
