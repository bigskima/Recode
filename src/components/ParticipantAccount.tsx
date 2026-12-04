import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, CalendarDays, Check, CheckCircle2, Clock3, Download, LogOut, Mail, MapPin, RefreshCw, Share2, ShieldCheck, Sparkles, UserRound, WalletCards } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { createRecodeFlyerBlob } from '../lib/recodeFlyer';

type SkillOption={id:string;name:string;category?:string};
type Attendance={checked_in_at:string;checkin_method:string}|null;
type Interest={skill_id:string;name:string;is_primary:boolean};
type AccountData={
 id:string;full_name:string;email:string;phone:string;department:string;institution:string|null;
 skill_level:string;primary_skill_id:string|null;other_skill_ids:string[];expectations:string;
 registration_code:string;qr_token:string;registration_status:string;photo_path:string|null;is_walk_in:boolean;
 interests:Interest[];attendance:Attendance;
 event:{name:string;starts_at:string;timezone:string;venue:string|null;venue_address:string|null};
};

function statusLabel(status:string){
 if(status==='confirmed')return 'Confirmed';
 if(status==='pending')return 'Awaiting confirmation';
 if(status==='cancelled')return 'Cancelled';
 return 'Registration update needed';
}

export default function ParticipantAccount({skills}:{skills:SkillOption[]}){
 const [email,setEmail]=useState('');
 const [signedEmail,setSignedEmail]=useState('');
 const [account,setAccount]=useState<AccountData|null>(null);
 const [loading,setLoading]=useState(true);
 const [sending,setSending]=useState(false);
 const [saving,setSaving]=useState(false);
 const [linkSent,setLinkSent]=useState(false);
 const [notice,setNotice]=useState('');
 const [error,setError]=useState('');
 const [primarySkill,setPrimarySkill]=useState('');
 const [otherSkills,setOtherSkills]=useState<string[]>([]);
 const [flyer,setFlyer]=useState<Blob|null>(null);
 const [flyerBusy,setFlyerBusy]=useState(false);

 const loadAccount=useCallback(async()=>{
  if(!supabase){setLoading(false);setError('The registration service is unavailable.');return;}
  setLoading(true);setError('');
  const {data,error:accountError}=await supabase.rpc('get_my_recode_account');
  if(accountError||!data?.success){
   setAccount(null);
   setError(data?.error||'We could not open this registration. Please use the email address you registered with.');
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
  if(!supabase){setLoading(false);setError('The registration service is unavailable.');return;}
  const client = supabase;
  let active=true;
  const initialize=async()=>{
   const {data:{session}}=await client.auth.getSession();
   if(!active)return;
   if(session?.user?.email){
    setSignedEmail(session.user.email);
    await loadAccount();
   }else{
    setLoading(false);
   }
  };
  void initialize();
  const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>{
   if(!active)return;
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
  if(!account){setFlyer(null);return;}
  setFlyerBusy(true);
  void (async()=>{
   let photoBlob:Blob|null=null;
   if(account.photo_path&&supabase){
    const {data}=await supabase.storage.from('recode-profile-photos').download(account.photo_path);
    photoBlob=data??null;
   }
   const blob=await createRecodeFlyerBlob({
    fullName:account.full_name,
    venue:account.event.venue_address||account.event.venue||'UNIZIK, Awka',
    startsAt:account.event.starts_at,
    photo:photoBlob
   });
   if(active)setFlyer(blob);
  })().catch(()=>{if(active)setNotice('Your flyer could not be prepared. Please try again.');}).finally(()=>{if(active)setFlyerBusy(false);});
  return()=>{active=false;};
 },[account]);

 const requestAccess=async(e:FormEvent)=>{
  e.preventDefault();
  if(!supabase)return;
  const value=email.trim().toLowerCase();
  if(!value){setNotice('Enter the email address used for your RECODE registration.');return;}
  setSending(true);setNotice('');setError('');
  const {error:sendError}=await supabase.auth.signInWithOtp({
   email:value,
   options:{shouldCreateUser:true,emailRedirectTo:window.location.origin+'/my-registration'}
  });
  setSending(false);
  if(sendError){setNotice('We could not send your secure sign-in link. Check the email address and try again.');return;}
  setLinkSent(true);
  setNotice('Your secure sign-in link has been sent. Open it on this device to view your registration.');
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
  if(saveError||!data?.success){setNotice(data?.error||'Your preferences could not be saved. Please try again.');return;}
  await loadAccount();
  setNotice('Your skill preferences have been updated.');
 };

 const downloadFlyer=()=>{
  if(!flyer||!account)return;
  const url=URL.createObjectURL(flyer);
  const a=document.createElement('a');a.href=url;a.download='recode-i-will-be-there.png';a.click();
  URL.revokeObjectURL(url);
 };

 const shareFlyer=async()=>{
  if(!flyer||!account)return;
  const file=new File([flyer],'recode-i-will-be-there.png',{type:'image/png'});
  const shareData={title:'I will be there — RECODE 1.0',text:'I’m attending RECODE 1.0 at UNIZIK. Join me for three days of practical digital skills training — all free.'};
  try{
   if(navigator.share&&navigator.canShare?.({files:[file]})){
    await navigator.share({...shareData,files:[file]});
   }else if(navigator.share){
    await navigator.share({...shareData,url:window.location.origin});
   }else if(navigator.clipboard){
    await navigator.clipboard.writeText(window.location.origin);
    setNotice('The RECODE event link has been copied. Your browser does not support sharing image files directly.');
   }else{
    setNotice('Direct image sharing is not supported in this browser. Use Download flyer instead.');
   }
  }catch(err){
   if(err instanceof DOMException&&err.name==='AbortError')return;
   setNotice('Sharing was not available. You can still download your flyer.');
  }
 };

 const passUrl=account?window.location.origin+'/pass/'+account.qr_token:'';
 const checkedIn=Boolean(account?.attendance);

 return <main className="participant-account-page">
  <div className="account-topbar">
   <a href="/" className="account-back"><ArrowLeft size={16}/> RECODE 1.0</a>
   {account&&<button className="account-signout" onClick={()=>void signOut()}><LogOut size={15}/> Sign out</button>}
  </div>
  <section className="account-shell">
   {!account?(
    <div className="account-auth-card">
     <div className="account-brand-mark">R<span>.</span></div>
     <span className="section-kicker">YOUR RECODE SPACE</span>
     <h1>Your registration,<br/><em>all in one place.</em></h1>
     <p className="account-intro">Open your personal RECODE account to review your details, update your skill interests, keep your event pass and share your “I will be there” flyer.</p>
     {loading?<div className="account-loading"><RefreshCw className="spin"/> Checking your sign-in…</div>:<form onSubmit={requestAccess} className="account-login-form">
      <label>Email used for registration<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email"/></label>
      <button className="button button-dark full" disabled={sending}>{sending?<RefreshCw className="spin"/>:<Mail size={17}/>} Send secure sign-in link</button>
      {linkSent&&<p className="account-link-sent"><CheckCircle2 size={16}/> Check your inbox and open the link on this device.</p>}
      {error&&<p className="account-inline-error">{error}</p>}
     </form>}
     {notice&&<p className="account-notice">{notice}</p>}
     <p className="account-footnote"><ShieldCheck size={14}/> Only the verified email address connected to a registration can open its details.</p>
    </div>
   ):(
    <>
     <header className="account-heading">
      <div><span className="section-kicker">RECODE 1.0 · PARTICIPANT ACCOUNT</span><h1>Welcome,<br/><em>{account.full_name.split(' ')[0]}.</em></h1><p>{signedEmail}</p></div>
      <span className={'account-status '+account.registration_status}>{statusLabel(account.registration_status)}</span>
     </header>
     {error&&<div className="account-inline-error">{error}<button onClick={()=>void loadAccount()}>Try again</button></div>}
     {notice&&<div className="account-notice">{notice}</div>}
     <div className="account-overview-grid">
      <article className="account-panel account-registration-panel">
       <div className="account-panel-title"><span><UserRound size={17}/> Registration details</span><span className="account-code">{account.registration_code}</span></div>
       <h2>{account.full_name}</h2>
       <div className="account-detail-grid">
        <div><small>EMAIL</small><strong>{account.email}</strong></div>
        <div><small>PHONE</small><strong>{account.phone}</strong></div>
        <div><small>DEPARTMENT / FIELD</small><strong>{account.department}</strong></div>
        <div><small>INSTITUTION</small><strong>{account.institution||'Not provided'}</strong></div>
        <div><small>EXPERIENCE</small><strong>{account.skill_level}</strong></div>
        <div><small>REGISTRATION TYPE</small><strong>{account.is_walk_in?'On-site registration':'Online registration'}</strong></div>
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
      <div className="account-panel-title"><span><Sparkles size={17}/> Your skill interests</span><span className="account-optional">YOU CAN CHANGE THESE BEFORE THE EVENT</span></div>
      <p>Choose a preferred skill area and any other areas you’d like to explore. You can also leave everything blank and decide later.</p>
      <label className="account-primary-select">Preferred skill area
       <select value={primarySkill} onChange={e=>{setPrimarySkill(e.target.value);setOtherSkills(old=>old.filter(id=>id!==e.target.value));}}>
        <option value="">I’m still exploring</option>{skills.map(skill=><option key={skill.id} value={skill.id}>{skill.name}</option>)}
       </select>
      </label>
      <div className="account-interest-chips">{skills.filter(skill=>skill.id!==primarySkill).map(skill=><button type="button" key={skill.id} className={otherSkills.includes(skill.id)?'account-interest-chip selected':'account-interest-chip'} onClick={()=>toggleOther(skill.id)}>{otherSkills.includes(skill.id)&&<Check size={13}/>} {skill.name}</button>)}</div>
      <button className="button button-dark" disabled={saving} onClick={()=>void savePreferences()}>{saving?<RefreshCw className="spin"/>:<Check size={16}/>} Save my preferences</button>
     </section>
     <div className="account-overview-grid account-lower-grid">
      <article className="account-panel account-pass-panel">
       <div className="account-panel-title"><span><WalletCards size={17}/> Your event pass</span><span className={checkedIn?'account-checked-label':'account-notchecked-label'}>{checkedIn?'ATTENDANCE RECORDED':'READY FOR EVENT DAY'}</span></div>
       {account.registration_status==='confirmed'?<>
        <div className="account-qr"><QRCodeSVG value={passUrl} size={190} level="H" includeMargin/></div>
        <p>Show this personal QR pass to the RECODE team when you arrive. They can scan it to record your attendance.</p>
        <div className="account-pass-meta"><strong>{account.registration_code}</strong><a href={passUrl} target="_blank" rel="noreferrer">Open full pass</a></div>
       </>:<div className="account-pending-pass"><Clock3 size={27}/><strong>Your pass will be ready once your registration is confirmed.</strong><span>We’ll keep your registration and skill preferences here.</span></div>}
       {checkedIn&&account.attendance&&<div className="account-attendance-confirm"><CheckCircle2 size={16}/> Checked in {new Date(account.attendance.checked_in_at).toLocaleString('en-NG',{timeZone:account.event.timezone||'Africa/Lagos'})}</div>}
      </article>
      <article className="account-panel account-flyer-panel">
       <div className="account-panel-title"><span><Sparkles size={17}/> Share your RECODE moment</span><span className="account-free-label">YOUR PERSONAL FLYER</span></div>
       <div className="account-flyer-preview"><div>RECODE <small>1.0</small></div><strong>I WILL BE<br/><em>THERE.</em></strong><span>{account.full_name}</span><small>11–13 DECEMBER 2026 · UNIZIK</small></div>
       <p>Share your personalised “I will be there” flyer directly to your favourite social apps. No need to save the image first on supported phones.</p>
       <div className="account-flyer-actions">
        <button className="button button-dark" disabled={!flyer||flyerBusy} onClick={()=>void shareFlyer()}>{flyerBusy?<RefreshCw className="spin"/>:<Share2 size={16}/>} Share flyer</button>
        <button className="export-btn" disabled={!flyer||flyerBusy} onClick={downloadFlyer}><Download size={15}/> Download</button>
       </div>
      </article>
     </div>
     <article className="account-panel account-attendance-panel">
      <div className="account-panel-title"><span><CheckCircle2 size={17}/> Event-day attendance</span><span className={checkedIn?'account-checked-label':'account-notchecked-label'}>{checkedIn?'PRESENT':'NOT CHECKED IN'}</span></div>
      {checkedIn?<p>Your attendance has been recorded. Keep this account available in case the event team needs to verify your details.</p>:<p>On 11–13 December, show the QR pass above at the check-in desk. If your phone cannot scan or display the code, give the team your registration code <strong>{account.registration_code}</strong> or the email/phone on your registration. They can find your details and record your attendance.</p>}
     </article>
    </>
   )}
  </section>
  <footer className="account-footer">LEARN. CREATE. RECODE. <span>HOSTED BY LOFCAF · UNIZIK</span></footer>
 </main>;
}
