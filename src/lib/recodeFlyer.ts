type RecodeFlyerOptions={fullName:string;venue?:string;startsAt?:string;photo?:Blob|null};

function roundedRect(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number){
 ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
}

export async function createRecodeFlyerBlob({fullName,venue='UNIZIK · AWKA',startsAt='2026-12-11T15:00:00+01:00',photo=null}:RecodeFlyerOptions):Promise<Blob>{
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;
 const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas is not available in this browser.');
 const orange='#ed6b2e',ink='#191916',paper='#f2eee6',muted='#c9c4b8',panel='#24231f';
 ctx.fillStyle=ink;ctx.fillRect(0,0,1080,1350);
 const glow=ctx.createRadialGradient(880,310,20,880,310,680);glow.addColorStop(0,'rgba(237,107,46,.23)');glow.addColorStop(1,'rgba(25,25,22,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,1080,850);
 ctx.strokeStyle='rgba(237,107,46,.15)';ctx.lineWidth=1;
 for(let i=0;i<12;i++){ctx.beginPath();ctx.arc(860,330,170+i*34,0,Math.PI*2);ctx.stroke();}
 if(photo){
  try{
   const bitmap=await createImageBitmap(photo);
   const cx=835,cy=485,r=112,scale=Math.max((r*2)/bitmap.width,(r*2)/bitmap.height),w=bitmap.width*scale,h=bitmap.height*scale;
   ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.clip();ctx.drawImage(bitmap,cx-w/2,cy-h/2,w,h);ctx.restore();bitmap.close();
   ctx.strokeStyle=orange;ctx.lineWidth=8;ctx.beginPath();ctx.arc(cx,cy,r+8,0,Math.PI*2);ctx.stroke();
   ctx.strokeStyle='rgba(242,238,230,.55)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx,cy,r+19,0,Math.PI*2);ctx.stroke();
  }catch{
   ctx.fillStyle='rgba(237,107,46,.18)';ctx.beginPath();ctx.arc(835,485,120,0,Math.PI*2);ctx.fill();
  }
 }else{
  ctx.fillStyle='rgba(242,238,230,.025)';ctx.font='900 520px Manrope,Arial,sans-serif';ctx.fillText('R',735,480);
 }
 ctx.fillStyle=orange;ctx.fillRect(58,58,8,1234);
 ctx.strokeStyle='rgba(237,107,46,.45)';ctx.lineWidth=1;roundedRect(ctx,38,38,1004,1274,23);ctx.stroke();
 ctx.fillStyle=paper;ctx.font='800 43px Manrope,Arial,sans-serif';ctx.fillText('RECODE',90,112);
 ctx.fillStyle=orange;ctx.font='700 23px Manrope,Arial,sans-serif';ctx.fillText('1.0',278,112);
 ctx.fillStyle=muted;ctx.font='600 16px Manrope,Arial,sans-serif';ctx.fillText('LIFE OF FAITH CAMPUS FELLOWSHIP',90,151);
 ctx.fillStyle=orange;ctx.font='700 16px Manrope,Arial,sans-serif';ctx.fillText('UNIZIK  /  LOFCAF',90,181);
 ctx.strokeStyle='rgba(242,238,230,.2)';ctx.beginPath();ctx.moveTo(90,220);ctx.lineTo(990,220);ctx.stroke();
 ctx.fillStyle=muted;ctx.font='700 17px Manrope,Arial,sans-serif';ctx.fillText('A NEW SKILL. A NEW POSSIBILITY.',90,290);
 ctx.fillStyle=paper;ctx.font='900 116px Manrope,Arial,sans-serif';ctx.fillText('I WILL BE',82,444);
 ctx.fillStyle=orange;ctx.font='900 154px Manrope,Arial,sans-serif';ctx.fillText('THERE.',82,606);
 ctx.fillStyle=muted;ctx.font='600 20px Manrope,Arial,sans-serif';ctx.fillText('AND I’M BRINGING MY CURIOSITY.',90,662);
 const safeName=fullName.trim().toUpperCase();
 ctx.fillStyle=paper;ctx.font='800 47px Manrope,Arial,sans-serif';
 const maxWidth=880;let nameLines:string[]=[];let current='';
 for(const word of safeName.split(/\s+/)){const test=current?current+' '+word:word;if(ctx.measureText(test).width>maxWidth&&current){nameLines.push(current);current=word;}else current=test;}
 if(current)nameLines.push(current);
 let nameY=760;for(const line of nameLines.slice(0,2)){ctx.fillText(line,90,nameY);nameY+=58;}
 ctx.fillStyle=orange;ctx.font='700 14px Manrope,Arial,sans-serif';ctx.fillText('MY FREE PLACE AT RECODE 1.0',90,nameY+8);
 roundedRect(ctx,78,900,920,238,18);ctx.fillStyle=panel;ctx.fill();
 ctx.fillStyle=orange;ctx.font='800 16px Manrope,Arial,sans-serif';ctx.fillText('11 — 13 DECEMBER '+new Date(startsAt).getFullYear(),112,957);
 ctx.fillStyle=paper;ctx.font='800 34px Manrope,Arial,sans-serif';ctx.fillText('THREE DAYS. ALL FREE.',112,1013);
 ctx.fillStyle=muted;ctx.font='600 19px Manrope,Arial,sans-serif';
 const venueText=venue.length>54?venue.slice(0,51)+'…':venue;ctx.fillText(venueText.toUpperCase(),112,1070);
 ctx.fillStyle=orange;ctx.font='700 14px Manrope,Arial,sans-serif';ctx.fillText('PRACTICAL DIGITAL SKILLS  ·  LEARN BY DOING',112,1110);
 ctx.fillStyle=paper;ctx.font='700 19px Manrope,Arial,sans-serif';ctx.fillText('LEARN IT. CREATE IT. RECODE IT.',90,1220);
 ctx.fillStyle=muted;ctx.font='500 14px Manrope,Arial,sans-serif';ctx.fillText('SHARE THE MOMENT  /  RECODE 1.0',90,1260);
 ctx.fillStyle=orange;ctx.font='800 18px Manrope,Arial,sans-serif';ctx.textAlign='right';ctx.fillText('I’LL BE THERE →',990,1260);ctx.textAlign='left';
 return await new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Could not create the RECODE flyer image.')),'image/png'));
}
