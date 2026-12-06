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
 deep:"#a72f17",
 amber:"#ff8a4d",
 ink:"#171411",
 inkPanel:"#241813",
 inkRaised:"#382016",
 warmText:"#fff0e3",
 muted:"#e5bda4",
 soft:"#b97855"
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
 ctx.shadowColor="rgba(0,0,0,.22)";
 ctx.shadowBlur=12;
 ctx.shadowOffsetY=5;
 fillCard(ctx,x,y,width,68,13,C.inkRaised);
 ctx.restore();

 rr(ctx,x,y,width,68,13);
 ctx.strokeStyle="rgba(255,138,77,.34)";
 ctx.lineWidth=1;
 ctx.stroke();

 fillCard(ctx,x+12,y+13,42,42,11,C.orange);
 ctx.fillStyle=C.warmText;
 ctx.font="900 14px Manrope,Arial,sans-serif";
 ctx.textAlign="center";
 ctx.textBaseline="alphabetic";
 ctx.fillText(String(index+1).padStart(2,"0"),x+33,y+39);

 wrap(ctx,label,x+68,y+29,width-84,18,2,C.warmText,14,800);
}

async function drawPartners(
 ctx:CanvasRenderingContext2D,
 partners:RecodeFlyerPartner[],
 y:number
){
 const approved=(partners||[]).filter(partner=>partner.name&&partner.name.trim()).slice(0,3);
 if(!approved.length){
  fit(ctx,"HOSTED BY LIFE OF FAITH CAMPUS FELLOWSHIP · UNIZIK",90,y+18,850,10,9,C.muted,800);
  return;
 }

 ctx.fillStyle=C.muted;
 ctx.font="800 9px Manrope,Arial,sans-serif";
 ctx.textAlign="left";
 ctx.fillText("WITH SUPPORT FROM",90,y);

 let x=90;
 for(const partner of approved){
  const diameter=34;
  const centerY=y+28;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x+diameter/2,centerY,diameter/2,0,Math.PI*2);
  ctx.fillStyle=C.inkRaised;
  ctx.fill();
  ctx.clip();

  const image=partner.logoUrl?await imageFrom(partner.logoUrl):null;
  if(image){
   const scale=Math.min((diameter-7)/image.naturalWidth,(diameter-7)/image.naturalHeight);
   const width=image.naturalWidth*scale;
   const height=image.naturalHeight*scale;
   ctx.drawImage(image,x+(diameter-width)/2,centerY-height/2,width,height);
  }else{
   ctx.fillStyle=C.amber;
   ctx.font="900 12px Manrope,Arial,sans-serif";
   ctx.textAlign="center";
   ctx.fillText(partner.name.slice(0,2).toUpperCase(),x+diameter/2,centerY+4);
  }
  ctx.restore();

  ctx.strokeStyle="rgba(255,138,77,.58)";
  ctx.lineWidth=1.2;
  ctx.beginPath();
  ctx.arc(x+diameter/2,centerY,diameter/2,0,Math.PI*2);
  ctx.stroke();

  fit(
   ctx,
   partner.name.length>17?partner.name.slice(0,15)+"…":partner.name,
   x+44,y+32,160,10,8,C.warmText,800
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

 // Full-bleed orange artwork: no large white or cream surfaces.
 const background=ctx.createLinearGradient(0,0,W,H);
 background.addColorStop(0,"#972713");
 background.addColorStop(.34,C.deep);
 background.addColorStop(.68,C.orange);
 background.addColorStop(1,"#f77738");
 ctx.fillStyle=background;
 ctx.fillRect(0,0,W,H);

 const glow=ctx.createRadialGradient(850,120,10,850,150,700);
 glow.addColorStop(0,"rgba(255,190,135,.35)");
 glow.addColorStop(1,"rgba(255,190,135,0)");
 ctx.fillStyle=glow;
 ctx.fillRect(340,0,740,720);

 const lowerGlow=ctx.createRadialGradient(100,1260,10,100,1260,520);
 lowerGlow.addColorStop(0,"rgba(70,17,10,.30)");
 lowerGlow.addColorStop(1,"rgba(70,17,10,0)");
 ctx.fillStyle=lowerGlow;
 ctx.fillRect(0,850,700,500);

 ctx.save();
 ctx.strokeStyle="rgba(255,231,210,.13)";
 ctx.lineWidth=2;
 for(let i=0;i<9;i++){
  ctx.beginPath();
  ctx.arc(1100,170,95+i*63,0,Math.PI*2);
  ctx.stroke();
 }
 ctx.restore();

 rr(ctx,22,22,1036,1306,30);
 ctx.strokeStyle="rgba(255,217,185,.62)";
 ctx.lineWidth=2;
 ctx.stroke();
 rr(ctx,31,31,1018,1288,23);
 ctx.strokeStyle="rgba(72,20,12,.26)";
 ctx.lineWidth=1;
 ctx.stroke();

 // Host identity on a compact dark badge, not a white tile.
 fillCard(ctx,66,52,72,72,18,C.inkPanel);
 rr(ctx,66,52,72,72,18);
 ctx.strokeStyle="rgba(255,138,77,.62)";
 ctx.lineWidth=1.5;
 ctx.stroke();
 if(hostLogo){
  ctx.save();
  ctx.beginPath();
  ctx.arc(102,88,27,0,Math.PI*2);
  ctx.clip();
  ctx.drawImage(hostLogo,75,61,54,54);
  ctx.restore();
 }else{
  ctx.fillStyle=C.amber;
  ctx.font="900 24px Manrope,Arial,sans-serif";
  ctx.textAlign="center";
  ctx.fillText("LF",102,97);
 }
 ctx.textAlign="left";
 fit(ctx,"LIFE OF FAITH",158,84,510,22,16,C.warmText,900);
 fit(ctx,"CAMPUS FELLOWSHIP · UNIZIK",159,109,510,10,9,C.muted,800);

 ctx.textAlign="right";
 fit(ctx,"RECODE",1018,84,240,30,25,C.warmText,900,"right");
 fit(ctx,"1.0  /  2026",1018,109,240,11,9,C.muted,800,"right");
 ctx.textAlign="left";

 ctx.strokeStyle="rgba(255,226,204,.34)";
 ctx.lineWidth=1;
 ctx.beginPath();
 ctx.moveTo(66,150);
 ctx.lineTo(1014,150);
 ctx.stroke();

 // Main charcoal feature panel with an orange light treatment.
 ctx.save();
 ctx.shadowColor="rgba(62,16,8,.36)";
 ctx.shadowBlur=30;
 ctx.shadowOffsetY=15;
 fillCard(ctx,54,174,972,520,30,C.inkPanel);
 ctx.restore();

 ctx.save();
 rr(ctx,54,174,972,520,30);
 ctx.clip();
 const heroGlow=ctx.createRadialGradient(850,360,10,850,390,440);
 heroGlow.addColorStop(0,"rgba(241,90,36,.34)");
 heroGlow.addColorStop(1,"rgba(241,90,36,0)");
 ctx.fillStyle=heroGlow;
 ctx.fillRect(470,174,556,520);

 ctx.strokeStyle="rgba(255,138,77,.12)";
 ctx.lineWidth=2;
 for(let i=0;i<5;i++){
  ctx.beginPath();
  ctx.arc(1000,220,70+i*58,0,Math.PI*2);
  ctx.stroke();
 }
 ctx.restore();

 fillCard(ctx,88,210,258,36,18,"#4a2117");
 rr(ctx,88,210,258,36,18);
 ctx.strokeStyle="rgba(255,138,77,.55)";
 ctx.lineWidth=1;
 ctx.stroke();
 fit(ctx,"MY RECODE MOMENT",106,234,224,10,9,C.amber,900);

 fit(ctx,"I WILL",88,365,550,102,78,C.warmText,900);
 fit(ctx,"ATTEND",84,462,580,104,78,C.orange,900);
 fit(ctx,"RECODE 1.0",92,520,545,32,27,C.warmText,900);
 fit(ctx,"THREE DAYS  ·  REAL SKILLS  ·  ALL FREE",94,549,545,12,10,C.muted,800);

 // Personal portrait sits on an orange / charcoal frame.
 const px=714;
 const py=230;
 const pw=244;
 const ph=330;
 ctx.save();
 ctx.shadowColor="rgba(0,0,0,.32)";
 ctx.shadowBlur=24;
 ctx.shadowOffsetY=10;
 fillCard(ctx,px-11,py-11,pw+22,ph+22,23,"#5a281a");
 ctx.restore();

 ctx.save();
 rr(ctx,px,py,pw,ph,16);
 ctx.clip();
 if(photo){
  await drawPhoto(ctx,photo,px,py,pw,ph);
 }else{
  const placeholder=ctx.createLinearGradient(px,py,px+pw,py+ph);
  placeholder.addColorStop(0,"#fa9a62");
  placeholder.addColorStop(1,C.deep);
  ctx.fillStyle=placeholder;
  ctx.fillRect(px,py,pw,ph);
  ctx.strokeStyle="rgba(255,225,202,.38)";
  ctx.lineWidth=1;
  for(let i=0;i<6;i++){
   ctx.beginPath();
   ctx.arc(px+pw/2,py+ph*.42,40+i*32,0,Math.PI*2);
   ctx.stroke();
  }
  ctx.fillStyle=C.warmText;
  ctx.font="900 174px Manrope,Arial,sans-serif";
  ctx.textAlign="center";
  ctx.fillText("R",px+pw/2,py+ph*.64);
 }
 const photoShade=ctx.createLinearGradient(0,py+ph-95,0,py+ph);
 photoShade.addColorStop(0,"rgba(23,20,17,0)");
 photoShade.addColorStop(1,"rgba(23,20,17,.82)");
 ctx.fillStyle=photoShade;
 ctx.fillRect(px,py+ph-95,pw,95);
 ctx.restore();

 rr(ctx,px,py,pw,ph,16);
 ctx.strokeStyle=C.orange;
 ctx.lineWidth=4;
 ctx.stroke();
 fillCard(ctx,px+12,py+ph-43,pw-24,29,8,C.ink);
 fit(ctx,"RECODE PARTICIPANT",px+24,py+ph-23,pw-48,10,9,C.warmText,900);

 // Participant name plaque: dark surface with orange microtype.
 fillCard(ctx,90,590,555,72,13,"#402017");
 rr(ctx,90,590,555,72,13);
 ctx.strokeStyle="rgba(255,138,77,.32)";
 ctx.lineWidth=1;
 ctx.stroke();
 ctx.fillStyle=C.amber;
 ctx.font="800 9px Manrope,Arial,sans-serif";
 ctx.textAlign="left";
 ctx.fillText("THIS IS MY RECODE MOMENT",110,613);
 fit(ctx,(fullName||"RECODE PARTICIPANT").trim(),110,642,515,22,13,C.warmText,900);

 // Skill cards on a dark panel, replacing the previous large white block.
 ctx.save();
 ctx.shadowColor="rgba(0,0,0,.24)";
 ctx.shadowBlur=22;
 ctx.shadowOffsetY=9;
 fillCard(ctx,54,720,972,304,25,C.inkPanel);
 ctx.restore();
 rr(ctx,54,720,972,304,25);
 ctx.strokeStyle="rgba(255,138,77,.36)";
 ctx.lineWidth=1.3;
 ctx.stroke();

 fit(ctx,"WHAT I'M LEARNING",90,765,500,25,21,C.warmText,900);
 fit(ctx,"FIVE PRACTICAL SKILL AREAS",92,788,460,9,8,C.amber,900);

 const cardWidth=278;
 const firstRowX=[90,401,712];
 learningAreas.forEach((skill,index)=>{
  const x=index<3?firstRowX[index]:246+(index-3)*309;
  const y=index<3?811:899;
  drawSkillCard(ctx,skill,index,x,y,cardWidth);
 });

 // Date and venue footer uses burnt orange / charcoal, not cream.
 ctx.save();
 ctx.shadowColor="rgba(0,0,0,.24)";
 ctx.shadowBlur=20;
 ctx.shadowOffsetY=8;
 fillCard(ctx,54,1047,972,252,25,"#321a13");
 ctx.restore();
 rr(ctx,54,1047,972,252,25);
 ctx.strokeStyle="rgba(255,138,77,.35)";
 ctx.lineWidth=1;
 ctx.stroke();

 fillCard(ctx,90,1074,182,31,15,C.orange);
 fit(ctx,"SAVE THE DATES",108,1095,146,9,8,C.warmText,900);
 fit(ctx,dates,90,1154,886,34,25,C.warmText,900);
 wrap(ctx,(venue||"UNIZIK, AWKA").toUpperCase(),92,1187,870,18,2,C.muted,12,700);
 await drawPartners(ctx,partners,1248);

 // The artwork carries one destination in its footer.
 ctx.strokeStyle="rgba(255,138,77,.28)";
 ctx.lineWidth=1;
 ctx.beginPath();
 ctx.moveTo(88,1310);
 ctx.lineTo(992,1310);
 ctx.stroke();
 fit(ctx,shareUrl,540,1330,860,11,9,C.warmText,800,"center");

 return toBlob(canvas);
}
