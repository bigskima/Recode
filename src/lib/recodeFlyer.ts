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
 light:"#ffb56f",
 lightTwo:"#ffa45a",
 orange:"#ff873d",
 orangeBright:"#ff742f",
 orangeDeep:"#d65326",
 ink:"#281811",
 inkPanel:"#261812",
 inkRaised:"#392219",
 warmText:"#fff0df",
 muted:"#f2c7a5",
 soft:"#7a381f"
};

const DEFAULT_SKILLS=[
 "AI Video Creation",
 "Smartphone Graphic Design",
 "Digital Marketing/Social Media Ads",
 "Content Creation & Video Editing",
 "Smartphone Web Development",
 "Photography & Videography"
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
 // Preserve the complete participant photo. Fit it inside the portrait frame
 // instead of center-cropping faces or cutting off the top/bottom of the image.
 const drawContained=(image:CanvasImageSource,imageWidth:number,imageHeight:number)=>{
  const inset=12;
  const availableWidth=width-inset*2;
  const availableHeight=height-inset*2;
  const scale=Math.min(availableWidth/imageWidth,availableHeight/imageHeight);
  const fittedWidth=imageWidth*scale;
  const fittedHeight=imageHeight*scale;
  const fittedX=x+(width-fittedWidth)/2;
  const fittedY=y+(height-fittedHeight)/2;

  const matte=ctx.createLinearGradient(x,y,x+width,y+height);
  matte.addColorStop(0,"#ffc98f");
  matte.addColorStop(1,"#ed8a45");
  ctx.fillStyle=matte;
  ctx.fillRect(x,y,width,height);
  ctx.drawImage(image,fittedX,fittedY,fittedWidth,fittedHeight);
 };

 try{
  const bitmap=await createImageBitmap(photo);
  drawContained(bitmap,bitmap.width,bitmap.height);
  bitmap.close();
 }catch{
  const objectUrl=URL.createObjectURL(photo);
  try{
   const image=await imageFrom(objectUrl);
   if(!image)throw new Error("The participant photo could not be opened.");
   drawContained(image,image.naturalWidth,image.naturalHeight);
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
 // Six equal, compact skill cards: two columns by three rows.
 ctx.save();
 ctx.shadowColor="rgba(74,31,12,.20)";
 ctx.shadowBlur=12;
 ctx.shadowOffsetY=5;
 fillCard(ctx,x,y,width,62,13,C.inkRaised);
 ctx.restore();

 rr(ctx,x,y,width,62,13);
 ctx.strokeStyle="rgba(255,181,111,.34)";
 ctx.lineWidth=1;
 ctx.stroke();

 fillCard(ctx,x+11,y+11,40,40,11,C.orange);
 ctx.fillStyle=C.ink;
 ctx.font="900 13px Manrope,Arial,sans-serif";
 ctx.textAlign="center";
 ctx.textBaseline="alphabetic";
 ctx.fillText(String(index+1).padStart(2,"0"),x+31,y+37);

 wrap(ctx,label,x+66,y+27,width-82,17,2,C.warmText,14,800);
}

async function drawPartners(
 ctx:CanvasRenderingContext2D,
 partners:RecodeFlyerPartner[],
 y:number
){
 const approved=(partners||[]).filter(partner=>partner.name&&partner.name.trim()).slice(0,3);
 if(!approved.length){
  fit(ctx,"HOSTED BY LIFE OF FAITH CAMPUS FELLOWSHIP · UNIZIK",90,y+16,850,9,8,C.muted,800);
  return;
 }

 ctx.fillStyle=C.muted;
 ctx.font="800 8px Manrope,Arial,sans-serif";
 ctx.textAlign="left";
 ctx.fillText("WITH SUPPORT FROM",90,y);

 let x=90;
 for(const partner of approved){
  const diameter=32;
  const centerY=y+26;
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
   ctx.fillStyle=C.orange;
   ctx.font="900 11px Manrope,Arial,sans-serif";
   ctx.textAlign="center";
   ctx.fillText(partner.name.slice(0,2).toUpperCase(),x+diameter/2,centerY+4);
  }
  ctx.restore();

  ctx.strokeStyle="rgba(255,181,111,.65)";
  ctx.lineWidth=1;
  ctx.beginPath();
  ctx.arc(x+diameter/2,centerY,diameter/2,0,Math.PI*2);
  ctx.stroke();

  fit(
   ctx,
   partner.name.length>17?partner.name.slice(0,15)+"…":partner.name,
   x+42,y+29,160,9,7,C.warmText,800
  );
  x+=220;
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
 const learningAreas=(skills.length?skills:DEFAULT_SKILLS).filter(Boolean).slice(0,6);

 // New light-orange editorial composition; no large white / cream panels.
 const background=ctx.createLinearGradient(0,0,W,H);
 background.addColorStop(0,"#ffbd7e");
 background.addColorStop(.42,"#ffa65e");
 background.addColorStop(.78,"#ff9348");
 background.addColorStop(1,"#ffb36f");
 ctx.fillStyle=background;
 ctx.fillRect(0,0,W,H);

 // Soft orange light and architectural rings add depth without darkening the canvas.
 const glow=ctx.createRadialGradient(835,280,10,835,280,610);
 glow.addColorStop(0,"rgba(255,224,183,.72)");
 glow.addColorStop(1,"rgba(255,224,183,0)");
 ctx.fillStyle=glow;
 ctx.fillRect(260,0,820,810);

 ctx.save();
 ctx.strokeStyle="rgba(128,55,23,.15)";
 ctx.lineWidth=2;
 for(let i=0;i<7;i++){
  ctx.beginPath();
  ctx.arc(1080,180,105+i*63,0,Math.PI*2);
  ctx.stroke();
 }
 ctx.restore();

 // Oversized abstract orange forms on the left edge.
 ctx.save();
 ctx.fillStyle="rgba(255,230,196,.20)";
 ctx.beginPath();
 ctx.ellipse(-95,570,190,390,-.24,0,Math.PI*2);
 ctx.fill();
 ctx.strokeStyle="rgba(255,240,217,.40)";
 ctx.lineWidth=2;
 ctx.beginPath();
 ctx.ellipse(-85,570,225,430,-.24,0,Math.PI*2);
 ctx.stroke();
 ctx.restore();

 rr(ctx,22,22,1036,1306,30);
 ctx.strokeStyle="rgba(110,48,20,.46)";
 ctx.lineWidth=2;
 ctx.stroke();
 rr(ctx,31,31,1018,1288,23);
 ctx.strokeStyle="rgba(255,240,218,.48)";
 ctx.lineWidth=1;
 ctx.stroke();

 // Restore the original Life of Faith / COT family logo from the public brand asset.
 ctx.save();
 ctx.beginPath();
 ctx.arc(104,84,38,0,Math.PI*2);
 ctx.fillStyle=C.warmText;
 ctx.fill();
 ctx.strokeStyle="rgba(110,48,20,.34)";
 ctx.lineWidth=1.4;
 ctx.stroke();
 ctx.save();
 ctx.beginPath();
 ctx.arc(104,84,34,0,Math.PI*2);
 ctx.clip();
 if(hostLogo){
  const logoScale=Math.min(64/hostLogo.naturalWidth,64/hostLogo.naturalHeight);
  const logoWidth=hostLogo.naturalWidth*logoScale;
  const logoHeight=hostLogo.naturalHeight*logoScale;
  ctx.drawImage(hostLogo,104-logoWidth/2,84-logoHeight/2,logoWidth,logoHeight);
 }else{
  ctx.fillStyle=C.orangeDeep;
  ctx.font="900 20px Manrope,Arial,sans-serif";
  ctx.textAlign="center";
  ctx.fillText("LF",104,91);
 }
 ctx.restore();
 ctx.restore();

 ctx.textAlign="left";
 fit(ctx,"LIFE OF FAITH",158,79,440,20,15,C.ink,900);
 fit(ctx,"CAMPUS FELLOWSHIP  ·  UNIZIK",159,101,440,9,8,C.soft,800);

 fillCard(ctx,820,54,188,52,18,C.ink);
 fit(ctx,"RECODE",844,79,132,18,16,C.warmText,900);
 fit(ctx,"1.0  /  2026",844,96,132,8,7,C.orange,900);

 ctx.strokeStyle="rgba(104,43,18,.34)";
 ctx.lineWidth=1;
 ctx.beginPath();
 ctx.moveTo(72,143);
 ctx.lineTo(1008,143);
 ctx.stroke();

 // Main headline area: typography is the hero; the portrait is an equal visual anchor.
 fillCard(ctx,88,180,228,34,17,"rgba(255,238,218,.55)");
 rr(ctx,88,180,228,34,17);
 ctx.strokeStyle="rgba(111,48,21,.28)";
 ctx.lineWidth=1;
 ctx.stroke();
 fit(ctx,"MY RECODE MOMENT",105,202,194,9,8,C.soft,900);

 fit(ctx,"I WILL",84,316,535,98,82,C.ink,900);
 fit(ctx,"ATTEND",80,408,545,98,82,C.ink,900);
 fit(ctx,"RECODE 1.0",90,463,530,32,27,C.orangeDeep,900);
 fit(ctx,"THREE DAYS  ·  REAL SKILLS  ·  ALL FREE",92,499,535,12,10,C.ink,800);

 // A short orange rule gives the headline a distinctive signature.
 fillCard(ctx,92,526,132,8,4,C.orangeDeep);
 fit(ctx,"LEARN IT. CREATE IT. RECODE IT.",92,565,520,10,9,C.soft,900);

 // Large participant portrait with an offset dark frame and a bright orange edge.
 const px=682;
 const py=188;
 const pw=296;
 const ph=390;
 ctx.save();
 ctx.shadowColor="rgba(76,34,14,.25)";
 ctx.shadowBlur=28;
 ctx.shadowOffsetY=12;
 fillCard(ctx,px-13,py+12,pw+26,ph+16,28,C.ink);
 ctx.restore();

 ctx.save();
 rr(ctx,px,py,pw,ph,22);
 ctx.clip();
 if(photo){
  await drawPhoto(ctx,photo,px,py,pw,ph);
 }else{
  const placeholder=ctx.createLinearGradient(px,py,px+pw,py+ph);
  placeholder.addColorStop(0,"#ffc488");
  placeholder.addColorStop(1,C.orange);
  ctx.fillStyle=placeholder;
  ctx.fillRect(px,py,pw,ph);
  ctx.strokeStyle="rgba(255,241,219,.62)";
  ctx.lineWidth=1.5;
  for(let i=0;i<6;i++){
   ctx.beginPath();
   ctx.arc(px+pw/2,py+ph*.42,48+i*37,0,Math.PI*2);
   ctx.stroke();
  }
  ctx.fillStyle=C.ink;
  ctx.font="900 205px Manrope,Arial,sans-serif";
  ctx.textAlign="center";
  ctx.fillText("R",px+pw/2,py+ph*.65);
 }
 const photoShade=ctx.createLinearGradient(0,py+ph-100,0,py+ph);
 photoShade.addColorStop(0,"rgba(27,18,13,0)");
 photoShade.addColorStop(1,"rgba(27,18,13,.78)");
 ctx.fillStyle=photoShade;
 ctx.fillRect(px,py+ph-100,pw,100);
 ctx.restore();

 rr(ctx,px,py,pw,ph,22);
 ctx.strokeStyle=C.orangeDeep;
 ctx.lineWidth=5;
 ctx.stroke();
 fillCard(ctx,px+18,py+ph-51,pw-36,34,10,C.ink);
 fit(ctx,"RECODE 1.0  ·  PARTICIPANT",px+34,py+ph-29,pw-68,10,9,C.warmText,900);

 // Participant identity spans both columns in a strong horizontal signature bar.
 fillCard(ctx,84,628,912,80,17,C.ink);
 ctx.fillStyle=C.orange;
 ctx.fillRect(84,628,9,80);
 ctx.fillStyle=C.orange;
 ctx.font="900 9px Manrope,Arial,sans-serif";
 ctx.textAlign="left";
 ctx.fillText("THIS IS MY RECODE MOMENT",112,654);
 fit(ctx,(fullName||"RECODE PARTICIPANT").trim(),112,689,842,30,18,C.warmText,900);

 // Six current learning areas displayed in a balanced two-column / three-row grid.
 fit(ctx,"SIX SKILLS. ONE BIG START.",88,768,650,28,23,C.ink,900);
 fit(ctx,"THE SKILL AREAS I'M COMING TO BUILD",90,792,650,9,8,C.soft,900);
 fit(ctx,"06",990,786,65,34,27,C.orangeDeep,900,"right");

 const cardWidth=438;
 const firstRowX= [88,554];
 learningAreas.forEach((skill,index)=>{
  const column=index%2;
  const row=Math.floor(index/2);
  drawSkillCard(ctx,skill,index,firstRowX[column],816+row*72,cardWidth);
 });

 // Dark footer anchors the event details while leaving the light orange as the dominant colour.
 ctx.save();
 ctx.shadowColor="rgba(74,31,12,.20)";
 ctx.shadowBlur=20;
 ctx.shadowOffsetY=8;
 fillCard(ctx,54,1066,972,252,24,C.ink);
 ctx.restore();

 fillCard(ctx,88,1090,170,30,15,C.orange);
 fit(ctx,"SAVE THE DATES",105,1111,136,9,8,C.ink,900);
 fit(ctx,dates,88,1160,886,33,24,C.warmText,900);
 wrap(ctx,(venue||"UNIZIK, AWKA").toUpperCase(),90,1193,874,17,2,C.muted,11,700);
 await drawPartners(ctx,partners,1244);

 ctx.strokeStyle="rgba(255,181,111,.32)";
 ctx.lineWidth=1;
 ctx.beginPath();
 ctx.moveTo(88,1286);
 ctx.lineTo(992,1286);
 ctx.stroke();
 fit(ctx,shareUrl,540,1309,860,10,8,C.orange,800,"center");

 return toBlob(canvas);
}
