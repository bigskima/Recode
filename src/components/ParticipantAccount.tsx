import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { BrowserQRCodeReader } from '@zxing/browser';
import { ArrowLeft, CalendarDays, Camera, Check, CheckCircle2, Clock3, Download, LogOut, Mail, MapPin, RefreshCw, Share2, ShieldCheck, Sparkles, UserRound, WalletCards } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { createRecodeFlyerBlob, type RecodeFlyerPartner } from '../lib/recodeFlyer';

type SkillOption={id:string;name:string;category?:string};
type AttendanceDay={day_number:number;label:string;event_date:string;checked_in_at:string|null;checkin_method:string|null};
type Interest={skill_id:string;name:string;is_primary:boolean};
type AccountData={
 id:string;full_name:string;email:string;phone:string;department:string;institution:string|null;
 skill_level:string;primary_skill_id:string|null;other_skill_ids:string[];expectations:string;
 registration_code:string;registration_status:string;photo_path:string|null;is_walk_in:boolean;
 interests:Interest[];attendance_days:AttendanceDay[];
 event:{name:string;starts_at:string;timezone:string;venue:string|null;venue_address:string|null};
};

function statusLabel(status:string){
 if(status==='confirmed')return 'Confirmed';
 if(status==='pending')return 'Registered';
 if(status==='cancelled')return 'Cancelled';
 return 'Please contact the event team';
}

export default function ParticipantAccount({skills}:{skills:SkillOption[]}){
 const [email,setEmail]=useState('');
 const [signedEmail,setSignedEmail]=useState('');
 const [account,setAccount]=useState<AccountData|null>(null);
 const [loading,setLoading]=useState(true);
 const [sending,setSending]=useState(false);
 const [saving,setSaving]=useState(false);
 const [linkSent,setLinkSent]=useState(false);
 const [password,setPassword]=useState('');
 const [recoveryMode,setRecoveryMode]=useState(false);
 const [newPassword,setNewPassword]=useState('');
 const [confirmPassword,setConfirmPassword]=useState('');
 const [notice,setNotice]=useState('');
 const [error,setError]=useState('');
 const [primarySkill,setPrimarySkill]=useState('');
 const [otherSkills,setOtherSkills]=useState<string[]>([]);
 const [flyer,setFlyer]=useState<Blob|null>(null);
 const [flyerAssets,setFlyerAssets]=useState<{photo:Blob|null;partners:RecodeFlyerPartner[]}>({photo:null,partners:[]});
 const [flyerBusy,setFlyerBusy]=useState(false);
 const [scannerOpen,setScannerOpen]=useState(false);
 const [scanBusy,setScanBusy]=useState(false);
 const [scanMessage,setScanMessage]=useState('');
 const [scanError,setScanError]=useState(false);
 const videoRef=useRef<HTMLVideoElement|null>(null);
 const recoveryActiveRef=useRef(false);

 const loadAccount=useCallback(async()=>{
  if(!supabase){setLoading(false);setError('Registration is temporarily unavailable. Please try again shortly.');return;}
  setLoading(true);setError('');
  const {data,error:accountError}=await supabase.rpc('get_my_recode_account');
  if(accountError||!data?.success){
   setAccount(null);
   setError((data?.error||'').toLowerCase().includes('could not find a recode registration')?'Your account is signed in, but a RECODE participant registration has not been saved for this email yet. Complete the registration form again using this same email.':(data?.error||'We could not find your registration. Please sign in with the email address you used to register.'));
   setLoading(false);
   return;
  }
  const value=data.participant as AccountData;
  setAccount(value);
  setPrimarySkill(value.primary_skill_id??'');
  setOtherSkills(value.other_skill_ids??[]);
  setSignedEmail(value.email);
  setLoading(false);
 },[]);

 useEffect(()=>{
  if(!supabase){setLoading(false);setError('Registration is temporarily unavailable. Please try again shortly.');return;}
  const client = supabase;
  let active=true;
  const initialize=async()=>{
   const recoveryRedirect=window.location.hash.includes('type=recovery')||new URLSearchParams(window.location.search).get('type')==='recovery';
   if(recoveryRedirect){recoveryActiveRef.current=true;setRecoveryMode(true);}
   const {data:{session}}=await client.auth.getSession();
   if(!active)return;
   if(recoveryRedirect){setEmail(session?.user?.email??'');setLoading(false);return;}
   if(session?.user?.email){
    setSignedEmail(session.user.email);
    await loadAccount();
   }else{
    setLoading(false);
   }
  };
  void initialize();
  const {data:{subscription}}=client.auth.onAuthStateChange((event,session)=>{
   if(!active)return;
   if(event==='PASSWORD_RECOVERY'){
    recoveryActiveRef.current=true;setRecoveryMode(true);setEmail(session?.user?.email??'');setPassword('');setNotice('Choose a new password for your RECODE account.');setLoading(false);return;
   }
   if(recoveryActiveRef.current)return;
   if(session?.user?.email){
    setSignedEmail(session.user.email);
    window.setTimeout(()=>{if(active)void loadAccount();},0);
   }else{
    setSignedEmail('');
    setAccount(null);
    setLoading(false);
   }
  });
  return()=>{active=false;subscription.unsubscribe();};
 },[loadAccount]);

 useEffect(()=>{
  let active=true;
  if(!account){setFlyer(null);setFlyerAssets({photo:null,partners:[]});return;}
  setFlyerBusy(true);
  void (async()=>{
   let photoBlob:Blob|null=null;
   if(account.photo_path&&supabase){
    const {data,error:photoError}=await supabase.storage.from('recode-profile-photos').download(account.photo_path);
    if(photoError||!data)throw new Error('Your saved profile photo could not be loaded. Refresh your account before downloading your flyer.');
    photoBlob=data;
   }
   let flyerPartners:RecodeFlyerPartner[]=[];
   if(supabase){const {data:eventRow}=await supabase.from('recode_events').select('id').eq('slug','recode-1-0').maybeSingle();if(eventRow?.id){const {data:partnerRows}=await supabase.from('recode_partners').select('name,sponsor_tier,logo_path').eq('event_id',eventRow.id).eq('published',true).eq('show_on_flyer',true).order('sort_order').limit(3);const partnerStorage=supabase.storage;flyerPartners=(partnerRows??[]).map(partner=>({name:partner.name,sponsorTier:partner.sponsor_tier,logoUrl:partner.logo_path?partnerStorage.from('recode-partner-logos').getPublicUrl(partner.logo_path).data.publicUrl:null}));}}
   const assets={photo:photoBlob,partners:flyerPartners};
   const blob=await createRecodeFlyerBlob({fullName:account.full_name,venue:account.event.venue_address||account.event.venue||'UNIZIK, Awka',startsAt:account.event.starts_at,photo:photoBlob,partners:flyerPartners,shareUrl:window.location.origin});
   if(active){setFlyerAssets(assets);setFlyer(blob);}
  })().catch((cause)=>{if(active)setNotice(cause instanceof Error?cause.message:'Your flyer could not be prepared. Please try again.');}).finally(()=>{if(active)setFlyerBusy(false);});
  return()=>{active=false;};
 },[account]);

 const requestAccess=async(e:FormEvent)=>{e.preventDefault();if(!supabase)return;const value=email.trim().toLowerCase();if(!value||!password){setNotice('Enter your registration email and password.');return;}setSending(true);setNotice('');setError('');const {error:loginError}=await supabase.auth.signInWithPassword({email:value,password});setSending(false);if(loginError){setNotice('Email or password is incorrect. Use the password you created during registration.');return;}setLinkSent(false);};

 const requestPasswordReset=async()=>{
  if(!supabase){setNotice('Password recovery is temporarily unavailable. Please try again shortly.');return;}
  const value=email.trim().toLowerCase();
  if(!value){setNotice('Enter the email address you used to register first.');return;}
  setSending(true);setNotice('');setError('');
  const {error:resetError}=await supabase.auth.resetPasswordForEmail(value,{redirectTo:`${window.location.origin}/my-registration`});
  setSending(false);
  if(resetError){setNotice(resetError.message.toLowerCase().includes('rate limit')?'A recovery email was recently requested. Wait a little before trying again, then check your inbox and spam folder.':'We could not send the recovery email. Please check the address and try again.');return;}
  setLinkSent(true);setNotice('If an account is registered with this email, a password reset link is on its way. Open the newest email to continue. Check Spam or Promotions if it is not in your inbox.');
 };

 const saveNewPassword=async(e:FormEvent)=>{
  e.preventDefault();if(!supabase)return;
  if(newPassword.length<8){setNotice('Choose a password with at least 8 characters.');return;}
  if(newPassword!==confirmPassword){setNotice('The new passwords do not match.');return;}
  setSending(true);setNotice('');
  const {error:updateError}=await supabase.auth.updateUser({password:newPassword});
  if(updateError){setSending(false);setNotice('We could not update your password. Request a fresh recovery email and open the newest link.');return;}
  recoveryActiveRef.current=false;await supabase.auth.signOut();setSending(false);setRecoveryMode(false);setNewPassword('');setConfirmPassword('');setPassword('');setLinkSent(false);
  setNotice('Your password has been changed. Sign in with your new password.');
 };

 const signOut=async()=>{
  await supabase?.auth.signOut();
  setAccount(null);setSignedEmail('');setLinkSent(false);setEmail('');setError('');setNotice('');
 };

 const toggleOther=(id:string)=>{
  setOtherSkills(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);
 };

 const savePreferences=async()=>{
  if(!supabase||!account)return;
  setSaving(true);setNotice('');
  const {data,error:saveError}=await supabase.rpc('update_my_recode_preferences',{
   p_primary_skill_id:primarySkill||null,
   p_other_skill_ids:otherSkills.filter(id=>id!==primarySkill)
  });
  setSaving(false);
  if(saveError||!data?.success){setNotice(data?.error||'Your skill choices could not be saved. Please try again.');return;}
  await loadAccount();
  setNotice('Your skill choices have been updated.');
 };


 const recordMyAttendance=useCallback(async(qrValue:string)=>{
  if(!supabase)return;
  setScanBusy(true);setScanMessage('');setScanError(false);
  const isTest=qrValue.startsWith('RECODE-TEST:');
  const qrToken=isTest?qrValue.slice('RECODE-TEST:'.length):qrValue;
  const {data,error}=await supabase.rpc(isTest?'checkin_my_recode_test_attendance':'checkin_my_recode_attendance',{p_qr_token:qrToken});
  setScanBusy(false);
  if(error||!data?.success){
   setScanError(true);setScanMessage(data?.error||error?.message||'We could not check you in. Please try again.');
   return;
  }
  if(isTest){
   setScanMessage(data.already_checked_in?`Your Day ${data.day_number} test scan was already recorded separately.`:`Your Day ${data.day_number} test scan was recorded successfully. This does not count as official event attendance.`);
   return;
  }
  setScanMessage(data.already_checked_in?`Your Day ${data.day_number} attendance was already recorded.`:`Your Day ${data.day_number} attendance has been recorded successfully.`);
  await loadAccount();
 },[loadAccount]);

 useEffect(()=>{
  if(!scannerOpen||!videoRef.current)return;
  const reader=new BrowserQRCodeReader();let active=true;let stopCamera:(()=>void)|undefined;
  reader.decodeFromVideoDevice(undefined,videoRef.current,(result,_error,controls)=>{
   stopCamera=()=>controls.stop();
   if(result&&active){
    const value=result.getText().trim();active=false;controls.stop();setScannerOpen(false);
    void recordMyAttendance(value);
   }
  }).then(controls=>{if(!active)controls.stop();else stopCamera=()=>controls.stop();})
   .catch(()=>{if(active){setScannerOpen(false);setScanError(true);setScanMessage('Camera access was unavailable. Allow camera access and try again.');}});
  return()=>{active=false;stopCamera?.();};
 },[scannerOpen,recordMyAttendance]);

 const downloadFlyer=async()=>{
  if(!account)return;
  if(account.photo_path&&!flyerAssets.photo){setNotice('Your profile photo has not finished loading. Refresh your account before downloading.');return;}
  setFlyerBusy(true);
  try{
   const currentFlyer=await createRecodeFlyerBlob({
    fullName:account.full_name,
    venue:account.event.venue_address||account.event.venue||'UNIZIK, Awka',
    startsAt:account.event.starts_at,
    photo:flyerAssets.photo,
    partners:flyerAssets.partners,
    shareUrl:window.location.origin
   });
   setFlyer(currentFlyer);
   const url=URL.createObjectURL(currentFlyer);
   const a=document.createElement('a');a.href=url;a.download='recode-count-me-in.png';a.click();
   window.setTimeout(()=>URL.revokeObjectURL(url),1500);
  }catch(cause){
   setNotice(cause instanceof Error?cause.message:'Your personalised flyer could not be downloaded. Please try again.');
  }finally{setFlyerBusy(false);}
 };

 const shareFlyer=async()=>{
  if(!account)return;
  if(account.photo_path&&!flyerAssets.photo){setNotice('Your profile photo has not finished loading. Refresh your account before sharing.');return;}
  setFlyerBusy(true);
  try{
   const shareUrl=window.location.origin;
   const currentFlyer=await createRecodeFlyerBlob({fullName:account.full_name,venue:account.event.venue_address||account.event.venue||'UNIZIK, Awka',startsAt:account.event.starts_at,photo:flyerAssets.photo,partners:flyerAssets.partners,shareUrl});
   setFlyer(currentFlyer);
   const file=new File([currentFlyer],'recode-i-will-attend.png',{type:'image/png'});
   const shareData={title:'I Will Attend — RECODE 1.0',text:'I’m attending RECODE 1.0 at UNIZIK — three days of practical digital skills training, completely free. Join me: '+shareUrl,url:shareUrl};
   if(navigator.share&&navigator.canShare?.({files:[file]})){
    await navigator.share({...shareData,files:[file]});
   }else if(navigator.share){
    await navigator.share(shareData);
   }else if(navigator.clipboard){
    await navigator.clipboard.writeText(shareUrl);
    setNotice('Your current RECODE link has been copied. Download the flyer to share the image separately.');
   }else{
    setNotice('Your current event link is '+shareUrl+'. Download the flyer to share the image separately.');
   }
  }catch(err){
   if(err instanceof DOMException&&err.name==='AbortError')return;
   setNotice(err instanceof Error?err.message:'Sharing was not available. You can still download your flyer.');
  }finally{setFlyerBusy(false);}
 };

 const checkedIn=Boolean(account?.attendance_days?.some(day=>day.checked_in_at));

 return <main className="participant-account-page">
  <div className="account-topbar">
   <a href="/" className="account-back"><ArrowLeft size={16}/> RECODE 1.0</a>
   {account&&<button className="account-signout" onClick={()=>void signOut()}><LogOut size={15}/> Sign out</button>}
  </div>
  <section className="account-shell">
   {!account?(
    <div className="account-auth-card">
     <div className="account-brand-mark">R<span>.</span></div>
     <span className="section-kicker">YOUR REGISTRATION</span>
     <h1>Your place,<br/><em>all in one place.</em></h1>
     <p className="account-intro">{recoveryMode?'Create a new password to regain access to your RECODE registration.':'Sign in with the email and password you used when registering. You can view your details and the days you’ve attended here.'}</p>
     {loading?<div className="account-loading"><RefreshCw className="spin"/> Signing you in…</div>:recoveryMode?<form onSubmit={saveNewPassword} className="account-login-form">
      <label>Email address<input type="email" value={email} readOnly autoComplete="email"/></label>
      <label>New password<input type="password" required minLength={8} value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="At least 8 characters" autoComplete="new-password"/></label>
      <label>Confirm new password<input type="password" required minLength={8} value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Enter the new password again" autoComplete="new-password"/></label>
      <button className="button button-dark full" disabled={sending}>{sending?<RefreshCw className="spin"/>:<ShieldCheck size={17}/>} Save new password</button>
     </form>:<form onSubmit={requestAccess} className="account-login-form">
      <label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email"/></label><label>Password<input type="password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Your account password" autoComplete="current-password"/></label>
      <button className="button button-dark full" disabled={sending}>{sending?<RefreshCw className="spin"/>:<Mail size={17}/>} Sign in to my account</button>
      <button type="button" className="account-recovery-action" onClick={()=>void requestPasswordReset()} disabled={sending}>Forgot your password?</button>
      {error&&<p className="account-inline-error">{error}</p>}
     </form>}
     {recoveryMode&&<button type="button" className="account-recovery-action" onClick={()=>{recoveryActiveRef.current=false;void supabase?.auth.signOut();setRecoveryMode(false);setNewPassword('');setConfirmPassword('');setNotice('');}}>Back to sign in</button>}
     {error&&signedEmail&&!recoveryMode&&<a className="button button-dark full" href="/?register=1">Complete my registration</a>}
     {notice&&<p className="account-notice">{notice}</p>}
     <p className="account-footnote"><ShieldCheck size={14}/> Your details are protected by your password.</p>
    </div>
   ):(
    <>
     <header className="account-heading">
      <div><span className="section-kicker">RECODE 1.0 · MY REGISTRATION</span><h1>Welcome,<br/><em>{account.full_name.split(' ')[0]}.</em></h1><p>{signedEmail}</p></div>
      <span className={'account-status '+account.registration_status}>{statusLabel(account.registration_status)}</span>
     </header>
     {error&&<div className="account-inline-error">{error}<button onClick={()=>void loadAccount()}>Try again</button></div>}
     {notice&&<div className="account-notice">{notice}</div>}
      <article className="account-panel account-flyer-panel">
       <div className="account-panel-title"><span><Sparkles size={17}/> Share your RECODE moment</span><span className="account-free-label">YOUR PERSONAL FLYER</span></div>
       <div className="account-flyer-preview"><div className="flyer-preview-host"><img src="/cot-family-logo.png" alt="Life of Faith Campus Fellowship logo"/><span>LIFE OF FAITH<small>CAMPUS FELLOWSHIP · UNIZIK</small></span></div><div className="flyer-preview-brand">RECODE <small>1.0</small></div><div className="flyer-preview-title"><span>THREE DAYS · REAL SKILLS · ALL FREE</span><strong>COUNT ME <em>IN.</em></strong></div><div className="flyer-preview-person"><span>THIS IS MY RECODE MOMENT</span><b>{account.full_name}</b><small>11—13 DECEMBER 2026 · UNIZIK</small></div></div>
       <p>Share your personalised “Count Me In” event flyer directly to your favourite social apps. No need to save the image first on supported phones.</p>
       <div className="account-flyer-actions">
        <button className="button button-dark" disabled={!flyer||flyerBusy} onClick={()=>void shareFlyer()}>{flyerBusy?<RefreshCw className="spin"/>:<Share2 size={16}/>} Share flyer</button>
        <button className="export-btn" disabled={!flyer||flyerBusy} onClick={downloadFlyer}><Download size={15}/> Download</button>
       </div>
      </article>
     <div className="account-overview-grid">
      <article className="account-panel account-registration-panel">
       <div className="account-panel-title"><span><UserRound size={17}/> Your details</span><span className="account-code">{account.registration_code}</span></div>
       <h2>{account.full_name}</h2>
       <div className="account-detail-grid">
        <div><small>EMAIL</small><strong>{account.email}</strong></div>
        <div><small>PHONE</small><strong>{account.phone}</strong></div>
        <div><small>DEPARTMENT / FIELD</small><strong>{account.department}</strong></div>
        <div><small>INSTITUTION</small><strong>{account.institution||'Not provided'}</strong></div>
        <div><small>EXPERIENCE LEVEL</small><strong>{account.skill_level}</strong></div>
        <div><small>HOW YOU REGISTERED</small><strong>{account.is_walk_in?'On-site registration':'Online registration'}</strong></div>
       </div>
      </article>
      <article className="account-panel account-event-panel">
       <div className="account-panel-title"><span><CalendarDays size={17}/> Event details</span><span className="account-free-label">FREE ENTRY</span></div>
       <h2>{account.event.name}</h2>
       <div className="account-event-meta"><CalendarDays size={16}/><span>{new Intl.DateTimeFormat('en-NG',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:account.event.timezone||'Africa/Lagos'}).format(new Date(account.event.starts_at))}<small>11–13 DECEMBER 2026 · THREE DAYS</small></span></div>
       <div className="account-event-meta"><MapPin size={16}/><span>{account.event.venue||'Venue details coming soon'}<small>{account.event.venue_address||'UNIZIK · AWKA'}</small></span></div>
      </article>
     </div>
     <section className="account-panel account-preferences-panel">
      <div className="account-panel-title"><span><Sparkles size={17}/> Skills you’re interested in</span><span className="account-optional">YOU CAN UPDATE THESE BEFORE THE EVENT</span></div>
      <p>Choose a preferred skill area and any other areas you’d like to explore. You can also leave everything blank and decide later.</p>
      <label className="account-primary-select">Preferred skill area
       <select value={primarySkill} onChange={e=>{setPrimarySkill(e.target.value);setOtherSkills(old=>old.filter(id=>id!==e.target.value));}}>
        <option value="">I’m still exploring</option>{skills.map(skill=><option key={skill.id} value={skill.id}>{skill.name}</option>)}
       </select>
      </label>
      <div className="account-interest-chips">{skills.filter(skill=>skill.id!==primarySkill).map(skill=><button type="button" key={skill.id} className={otherSkills.includes(skill.id)?'account-interest-chip selected':'account-interest-chip'} onClick={()=>toggleOther(skill.id)}>{otherSkills.includes(skill.id)&&<Check size={13}/>} {skill.name}</button>)}</div>
      <button className="button button-dark" disabled={saving} onClick={()=>void savePreferences()}>{saving?<RefreshCw className="spin"/>:<Check size={16}/>} Save my skill choices</button>
     </section>
     <div className="account-overview-grid account-lower-grid">
      <article className="account-panel account-pass-panel">
       <div className="account-panel-title"><span><WalletCards size={17}/> Your attendance</span><span className={checkedIn?'account-checked-label':'account-notchecked-label'}>{checkedIn?'ATTENDANCE RECORDED':'READY TO CHECK IN'}</span></div>
       {account.registration_status!=='cancelled'?<>
        <div className="account-self-scan">
         <div className="account-camera-mark"><Camera size={30}/></div>
         <strong>Check in for today</strong>
         <p>Use your camera to scan the official QR on the event day. For pre-event testing, scan a clearly labelled TEST QR supplied by an organiser; test scans are stored separately and never count as attendance.</p>
         {scannerOpen&&<video ref={videoRef} className="qr-video" muted playsInline/>}
         <button className="button button-dark" onClick={()=>{setScanMessage('');setScanError(false);setScannerOpen(v=>!v);}} disabled={scanBusy}><Camera size={16}/>{scannerOpen?'Close camera':'Open camera to scan'}</button>
         {scanBusy&&<div className="account-loading"><RefreshCw className="spin"/> Checking you in…</div>}
         {scanMessage&&<div className={scanError?'account-inline-error':'account-attendance-confirm'}>{scanError?null:<CheckCircle2 size={16}/>} {scanMessage}</div>}
        </div>
        <div className="account-pass-meta"><strong>{account.registration_code}</strong><span>Keep this code in case the event team needs to find your registration.</span></div>
       </>:<div className="account-pending-pass"><Clock3 size={27}/><strong>Your place is saved.</strong><span>We’ll keep your registration and skill choices here.</span></div>}
       <div className="participant-day-attendance">{(account.attendance_days??[]).map(day=><div className="participant-day-row" key={day.day_number}><div><strong>{day.label}</strong><small>{new Date(day.event_date+'T12:00:00').toLocaleDateString('en-NG',{day:'numeric',month:'short',year:'numeric'})}</small></div>{day.checked_in_at?<span className="account-checked-label">Present · {new Date(day.checked_in_at).toLocaleTimeString('en-NG',{hour:'2-digit',minute:'2-digit',timeZone:account.event.timezone||'Africa/Lagos'})}</span>:<span className="account-notchecked-label">Not recorded</span>}</div>)}</div>
      </article>

     </div>
     <article className="account-panel account-attendance-panel">
      <div className="account-panel-title"><span><CheckCircle2 size={17}/> Your three-day attendance</span><span className={checkedIn?'account-checked-label':'account-notchecked-label'}>{(account.attendance_days??[]).filter(day=>day.checked_in_at).length}/3 DAYS ATTENDED</span></div>
      <p>Scan the QR displayed for each day you attend. Your Day 1, Day 2 and Day 3 records are kept separately. If your phone cannot scan, give the team your registration code <strong>{account.registration_code}</strong> so they can find your details and record that day's attendance.</p>
     </article>
    </>
   )}
  </section>
  <footer className="account-footer">LEARN. CREATE. RECODE. <span>HOSTED BY LOFCAF · UNIZIK</span></footer>
 </main>;
}
