import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, CalendarDays, Check, ChevronDown, Clock3, Code2, Cpu, Layers3, Menu, QrCode, Sparkles, Users, X, Zap, Camera, LoaderCircle, LockKeyhole, Download, Instagram, Linkedin, Mail, MapPin, Monitor, Smartphone, Palette, BrainCircuit, BarChart3, ShieldCheck } from 'lucide-react';
import { supabase } from './lib/supabase';
const AdminWorkspace = lazy(() => import('./components/AdminWorkspace'));
const ParticipantPass = lazy(() => import('./components/ParticipantPass'));

type Skill = { id: string; name: string; category?: string };
type EventInfo = { id: string; name: string; starts_at: string; venue?: string | null; venue_address?: string | null; registration_open: boolean; flyer_theme?: string | null };
type ProgrammeItem = { id:string; title:string; description:string|null; starts_at:string|null; ends_at:string|null; location:string|null };
type Speaker = { id:string; full_name:string; title:string|null; bio:string|null; photo_path:string|null };
const fallbackSkills = ['Web Development','Mobile App Development','UI/UX Design','Graphic Design','Artificial Intelligence','Data Analysis','Cybersecurity','Cloud Computing','Digital Marketing','Product Management','Other'];
const skillIcons = [Code2, Smartphone, Palette, Layers3, BrainCircuit, BarChart3, ShieldCheck, Cpu, Sparkles, Monitor, Zap];

function useCountdown(target: string) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(timer); }, []);
  const diff = Math.max(0, new Date(target).getTime() - now);
  return { days: Math.floor(diff / 86400000), hours: Math.floor(diff / 3600000) % 24, minutes: Math.floor(diff / 60000) % 60, seconds: Math.floor(diff / 1000) % 60, passed: diff === 0 };
}

function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(window.location.pathname.startsWith('/admin'));
  const [eventInfo, setEventInfo] = useState<EventInfo | null>(null);
  const [skills, setSkills] = useState<Skill[]>(fallbackSkills.map((name, i) => ({ id: String(i), name })));
  const [programme,setProgramme]=useState<ProgrammeItem[]>([]);
  const [speakers,setSpeakers]=useState<Speaker[]>([]);
  const [notice, setNotice] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminCreate, setAdminCreate] = useState(false);
  const [adminWorkspace, setAdminWorkspace] = useState(false);
  const closeAdminWorkspace = useCallback(() => setAdminWorkspace(false), []);
  const [adminBusy, setAdminBusy] = useState(false);
  const countdown = useCountdown(eventInfo?.starts_at ?? '2026-12-11T09:00:00+01:00');

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    Promise.all([
      supabase.from('recode_events').select('id,name,starts_at,venue,venue_address,registration_open,flyer_theme').eq('slug','recode-1-0').maybeSingle(),
      supabase.from('recode_skill_options').select('id,name,category').eq('active',true).order('sort_order'),
      supabase.from('recode_programme_items').select('id,title,description,starts_at,ends_at,location').eq('published',true).order('sort_order'),
      supabase.from('recode_speakers').select('id,full_name,title,bio,photo_path').eq('published',true).order('sort_order'),
    ]).then(([eventResult, skillResult, programmeResult, speakerResult]) => {
      if (!alive) return;
      if (eventResult.data) setEventInfo(eventResult.data as EventInfo);
      if (skillResult.data?.length) setSkills(skillResult.data as Skill[]);
      if (programmeResult.data) setProgramme(programmeResult.data as ProgrammeItem[]);
      if (speakerResult.data) setSpeakers(speakerResult.data as Speaker[]);
    });
    return () => { alive = false; };
  }, []);

  const eventDate = useMemo(() => new Date(eventInfo?.starts_at ?? '2026-12-11T09:00:00+01:00'), [eventInfo]);
  const dateLabel = new Intl.DateTimeFormat('en-NG', { weekday:'long', day:'numeric', month:'long', year:'numeric', timeZone:'Africa/Lagos' }).format(eventDate);
  const openRegistration = () => { if (eventInfo && !eventInfo.registration_open) { setNotice('Registration is currently closed.'); return; } setRegisterOpen(true); };
  if (window.location.pathname.startsWith('/pass/')) return <Suspense fallback={<div className="public-pass-page">Loading your pass…</div>}><ParticipantPass token={decodeURIComponent(window.location.pathname.split('/')[2] ?? '')}/></Suspense>;

  async function handleAdminLogin(e: FormEvent) {
    e.preventDefault();
    if (!supabase) { setNotice('Connect the Supabase environment variables to sign in.'); return; }
    setAdminBusy(true);
    if (adminCreate) {
      const { data, error } = await supabase.auth.signUp({ email: adminEmail, password: adminPassword, options: { emailRedirectTo: window.location.origin } });
      if (error) { setAdminBusy(false); setNotice(error.message); return; }
      if (data.session) {
        const { data: boot, error: bootError } = await supabase.rpc('bootstrap_recode_owner');
        setAdminBusy(false);
        if (bootError || !boot?.success) { setNotice(boot?.error || bootError?.message || 'Owner setup could not be completed.'); return; }
        setAdminOpen(false); setAdminWorkspace(true); return;
      }
      setAdminBusy(false); setNotice('Check your email to confirm your account, then return here to sign in.');
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({ email: adminEmail, password: adminPassword });
    setAdminBusy(false);
    if (error) setNotice(error.message);
    else { await supabase.rpc('bootstrap_recode_owner'); setAdminOpen(false); setAdminWorkspace(true); }
  }

  return <div className="site-shell">
    <header className="topbar">
      <a className="brand" href="#home" aria-label="Recode home"><span className="brand-mark">R<span>.</span></span><span className="brand-name">RECODE <small>1.0</small></span></a>
      <nav className={menuOpen ? 'nav-links open' : 'nav-links'}>
        <a href="#experience" onClick={() => setMenuOpen(false)}>The experience</a>
        <a href="#tracks" onClick={() => setMenuOpen(false)}>Learning tracks</a>
        <a href="#schedule" onClick={() => setMenuOpen(false)}>Programme</a>
        <button className="nav-cta" onClick={() => { openRegistration(); setMenuOpen(false); }}>Secure your spot <ArrowUpRight size={16}/></button>
      </nav>
      <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">{menuOpen ? <X/> : <Menu/>}</button>
    </header>

    <main id="home">
      <section className="hero">
        <div className="hero-grain"></div>
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot"></span> THE NEXT GENERATION STARTS HERE</div>
          <h1>Don't just<br/><em>learn</em> tech.<br/><span>Recode</span> your future.</h1>
          <p className="hero-intro">A hands-on bootcamp for curious minds ready to turn ideas into real-world skills. Find your people, build something meaningful, and take your next step.</p>
          <div className="hero-actions"><button className="button button-light" onClick={openRegistration}>I'm in <ArrowUpRight size={18}/></button><a className="text-link" href="#experience">Explore the experience <ArrowDown size={15}/></a></div>
          <div className="hero-meta"><span><CalendarDays size={15}/>{dateLabel}</span><span><MapPin size={15}/>{eventInfo?.venue || 'Venue details coming soon'}</span></div>
        </div>
        <div className="hero-art" aria-label="Abstract 3D creative technology artwork">
          <div className="orbit orbit-one"></div><div className="orbit orbit-two"></div>
          <div className="art-core"><span className="core-r">R</span><span className="core-dot"></span></div>
          <div className="float-card card-code"><span className="mini-label">BUILD</span><Code2 size={25}/><span>Ideas into impact</span></div>
          <div className="float-card card-ai"><span className="mini-label">EXPLORE</span><BrainCircuit size={25}/><span>What's next?</span></div>
          <div className="art-index">RC / 001<br/><span>EST. 2026</span></div>
          <div className="art-caption">A new way<br/>to see what's possible.</div>
        </div>
        <div className="hero-bottom"><span>SCROLL TO DISCOVER</span><div className="scroll-line"></div><span>01 — 04</span></div>
      </section>

      <section className="countdown-section">
        <div><span className="section-kicker">MARK YOUR CALENDAR</span><h2>The countdown<br/>is already on.</h2></div>
        <div className="countdown-grid">{[['DAYS',countdown.days],['HOURS',countdown.hours],['MINUTES',countdown.minutes],['SECONDS',countdown.seconds]].map(([label,value])=><div className="count-unit" key={label}><strong>{String(value).padStart(2,'0')}</strong><span>{label}</span></div>)}</div>
        <div className="count-note"><span className="live-dot"></span> {countdown.passed ? 'The programme has started' : 'Until we meet, learn and build.'}</div>
      </section>

      <section className="intro-section section-pad" id="experience">
        <div className="section-kicker">01 / THE RECODE EXPERIENCE</div>
        <div className="intro-grid"><h2>Curiosity is<br/>your <em>superpower.</em></h2><div className="intro-copy"><p className="large-copy">Technology is moving fast. Your potential should move faster.</p><p>Recode 1.0 brings ambitious beginners and growing creators into one room to explore digital skills, learn from people doing the work, and discover what they can create with the right tools and community.</p><a href="#tracks" className="under-link">Find your track <ArrowUpRight size={16}/></a></div></div>
        <div className="experience-image"><div className="image-overlay"></div><div className="image-label"><span>LEARN TOGETHER</span><strong>Make room<br/>for possibility.</strong></div><div className="image-stamp">RECODE<br/>1.0</div></div>
      </section>

      <section className="tracks-section section-pad" id="tracks">
        <div className="section-head"><div><div className="section-kicker">02 / CHOOSE YOUR DIRECTION</div><h2>One room.<br/><em>Many possibilities.</em></h2></div><p>Follow the skill that sparks something in you. You don't need to know it all — just be ready to begin.</p></div>
        <div className="track-grid">{skills.slice(0,8).map((skill,i)=>{const Icon=skillIcons[i%skillIcons.length];return <button className="track-card" key={skill.id} onClick={openRegistration}><span className="track-number">0{i+1}</span><Icon size={27} strokeWidth={1.5}/><strong>{skill.name}</strong><span className="track-arrow"><ArrowUpRight size={18}/></span></button>})}</div>
        <div className="tracks-foot"><span>MORE THAN A CLASS. A STARTING POINT.</span><button className="button button-dark" onClick={()=>setRegisterOpen(true)}>Choose your track <ArrowRight size={17}/></button></div>
      </section>

      <section className="manifesto-section">
        <div className="manifesto-orb"></div><div className="section-kicker">03 / WHAT YOU'LL TAKE AWAY</div>
        <h2>Come with questions.<br/><em>Leave with momentum.</em></h2>
        <div className="outcome-grid"><div><span>01</span><strong>Practical skills</strong><p>Get hands-on with tools, workflows and the thinking behind digital creation.</p></div><div><span>02</span><strong>A clearer direction</strong><p>Explore paths in technology and find the areas you want to grow in.</p></div><div><span>03</span><strong>Your people</strong><p>Meet collaborators, mentors and fellow learners who want to build what's next.</p></div></div>
      </section>

      <section className="schedule-section section-pad" id="schedule">
        <div className="section-kicker">04 / THE GATHERING</div><div className="schedule-layout"><div><h2>One day can<br/>change your <em>trajectory.</em></h2><p>Save the date. {programme.length?'Explore the programme below.':'Programme timings and facilitator announcements will be shared as they are confirmed.'}</p><button className="button button-dark" onClick={()=>setRegisterOpen(true)}>Join Recode 1.0 <ArrowUpRight size={17}/></button></div><div className="event-ticket"><div className="ticket-top"><span>RECODE / 1.0</span><span>ADMIT ONE</span></div><div className="ticket-date">{new Intl.DateTimeFormat('en-NG',{day:'2-digit',timeZone:'Africa/Lagos'}).format(eventDate)}<span>{new Intl.DateTimeFormat('en-NG',{month:'short',timeZone:'Africa/Lagos'}).format(eventDate).toUpperCase()}</span></div><div className="ticket-bottom"><div><span>DATE</span><strong>{dateLabel}</strong></div><div><span>TIME</span><strong>{new Intl.DateTimeFormat('en-NG',{hour:'numeric',minute:'2-digit',timeZone:'Africa/Lagos'}).format(eventDate)} WAT</strong></div><div><span>LOCATION</span><strong>{eventInfo?.venue||'To be announced'}</strong></div></div><div className="ticket-barcode">|||| || ||| || |||| | ||| ||</div></div></div>
        {programme.length>0&&<div className="programme-list">{programme.map((item,i)=><article className="programme-row" key={item.id}><span>{String(i+1).padStart(2,'0')}</span><div><strong>{item.title}</strong><p>{item.description}</p></div><time>{item.starts_at?new Intl.DateTimeFormat('en-NG',{hour:'numeric',minute:'2-digit',timeZone:'Africa/Lagos'}).format(new Date(item.starts_at)):'Time TBA'}{item.ends_at?' – '+new Intl.DateTimeFormat('en-NG',{hour:'numeric',minute:'2-digit',timeZone:'Africa/Lagos'}).format(new Date(item.ends_at)):''}{item.location?' · '+item.location:''}</time></article>)}</div>}
      </section>
      <section className="speakers-section section-pad"><div className="section-kicker">05 / PEOPLE WHO INSPIRE</div><div className="speakers-heading"><h2>Learn from<br/><em>the doers.</em></h2><p>Meet the people sharing their experience, ideas and practical insight at Recode 1.0.</p></div>{speakers.length? <div className="speaker-grid">{speakers.map(s=><article className="speaker-card" key={s.id}>{s.photo_path&&supabase&&<img src={supabase.storage.from('recode-profile-photos').getPublicUrl(s.photo_path).data.publicUrl} alt={s.full_name}/>}<strong>{s.full_name}</strong><span>{s.title||'Facilitator'}</span><p>{s.bio}</p></article>)}</div>:<div className="speaker-coming">FACILITATORS & SPEAKERS WILL BE ANNOUNCED SOON.</div>}</section>

      <section className="final-cta"><div className="section-kicker">YOUR NEXT CHAPTER STARTS HERE</div><h2>Ready to make<br/><em>something happen?</em></h2><p>Bring your curiosity. We'll bring the room, the tools and the energy.</p><button className="button button-light" onClick={()=>setRegisterOpen(true)}>Register for Recode <ArrowUpRight size={18}/></button><span className="cta-ghost">R.</span></section>
    </main>

    <footer className="footer"><a className="brand brand-footer" href="#home"><span className="brand-mark">R<span>.</span></span><span className="brand-name">RECODE <small>1.0</small></span></a><span>LEARN. BUILD. BECOME.</span><div><a href="mailto:hello@recode.ng"><Mail size={16}/></a><a href="#home"><Instagram size={16}/></a><a href="#home"><Linkedin size={16}/></a></div><small>© 2026 RECODE 1.0. ALL RIGHTS RESERVED.</small><button className="admin-link" onClick={()=>setAdminOpen(true)}><LockKeyhole size={12}/> ORGANISER ACCESS</button></footer>

    {adminWorkspace && <Suspense fallback={<div className="admin-workspace"><div className="admin-loading">Opening organiser workspace…</div></div>}><AdminWorkspace onClose={closeAdminWorkspace} onNotice={setNotice}/></Suspense>}
    {registerOpen && <RegistrationModal skills={skills} flyerTheme={eventInfo?.flyer_theme??'dark-editorial'} onClose={()=>setRegisterOpen(false)} onNotice={setNotice}/>}
    {adminOpen && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setAdminOpen(false)}}><form className="admin-modal" onSubmit={handleAdminLogin}><button type="button" className="modal-close" onClick={()=>setAdminOpen(false)}><X/></button><span className="section-kicker">RECODE / ORGANISER</span><LockKeyhole size={30}/><h2>{adminCreate?'Set up owner access.':'Welcome back.'}</h2><p>{adminCreate?'Create the first organiser account using the approved owner email.':'Sign in to manage registrations and event operations.'}</p><label>Email address<input type="email" required value={adminEmail} onChange={e=>setAdminEmail(e.target.value)} placeholder="you@example.com"/></label><label>Password<input type="password" required value={adminPassword} onChange={e=>setAdminPassword(e.target.value)} placeholder="Your password"/></label><button className="button button-dark full" disabled={adminBusy}>{adminBusy?<LoaderCircle className="spin"/>:adminCreate?'Create owner account':'Sign in'} <ArrowRight size={16}/></button><button type="button" className="admin-toggle" onClick={()=>setAdminCreate(!adminCreate)}>{adminCreate?'Already have access? Sign in':'First time? Set up owner access'}</button></form></div>}
    {notice && <div className="toast" role="status">{notice}<button onClick={()=>setNotice('')}><X size={15}/></button></div>}
  </div>;
}

function RegistrationModal({skills,flyerTheme,onClose,onNotice}:{skills:Skill[];flyerTheme:string;onClose:()=>void;onNotice:(s:string)=>void}) {
  const [form,setForm]=useState({full_name:'',email:'',phone:'',department:'',institution:'',skill_level:'Beginner',primary_skill_id:'',expectations:''});
  const [otherSkills,setOtherSkills]=useState<string[]>([]);
  const [photo,setPhoto]=useState<File|null>(null);
  const [busy,setBusy]=useState(false);
  const [done,setDone]=useState(false);
  const [registrationCode,setRegistrationCode]=useState('');
  const update=(key:string,value:string)=>setForm(old=>({...old,[key]:value}));
  const toggle=(id:string)=>setOtherSkills(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);
  async function submit(e:FormEvent) {
    e.preventDefault();
    if(!supabase){onNotice('The registration service is being connected. Please check back shortly.');return;}
    if(!form.primary_skill_id){onNotice('Please select your primary learning track.');return;}
    setBusy(true);
    let photoPath:string|null=null;
    if(photo){
      if(photo.size>5*1024*1024||!['image/jpeg','image/png','image/webp'].includes(photo.type)){setBusy(false);onNotice('Choose a JPG, PNG or WebP photo under 5MB.');return;}
      const safeName=photo.name.replace(/[^a-zA-Z0-9.-]/g,'-');
      photoPath='participants/'+crypto.randomUUID()+'-'+safeName;
      const {error:uploadError}=await supabase.storage.from('recode-profile-photos').upload(photoPath,photo,{upsert:false,contentType:photo.type});
      if(uploadError){setBusy(false);onNotice('Photo upload failed. Please try again or continue without a photo.');return;}
    }
    const {data,error}=await supabase.rpc('register_recode_participant',{
      p_full_name:form.full_name,p_email:form.email,p_phone:form.phone,p_department:form.department,
      p_institution:form.institution,p_skill_level:form.skill_level,p_primary_skill_id:form.primary_skill_id,
      p_other_skill_ids:otherSkills,p_expectations:form.expectations,p_photo_path:photoPath
    });
    setBusy(false);
    if(error||!data?.success){onNotice(data?.error||error?.message||'Registration could not be completed. Please try again.');return;}
    setRegistrationCode(data.registration_code||'');setDone(true);
  }
  async function downloadFlyer(){
    const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;
    const ctx=canvas.getContext('2d');if(!ctx)return;
    const palette=flyerTheme==='warm-paper'?{bg:'#eee6d8',accent:'#93684c',text:'#29241f',glow:'#d4b99e',muted:'#756b60'}:flyerTheme==='bold-contrast'?{bg:'#171717',accent:'#e0a1a1',text:'#ffffff',glow:'#743f3f',muted:'#c5baba'}:{bg:'#191916',accent:'#c59b7a',text:'#f2eee6',glow:'#a77b5e',muted:'#d6cfc3'};
    ctx.fillStyle=palette.bg;ctx.fillRect(0,0,1080,1350);
    const glow=ctx.createRadialGradient(830,360,40,830,360,600);glow.addColorStop(0,palette.glow);glow.addColorStop(1,palette.bg);ctx.fillStyle=glow;ctx.fillRect(0,0,1080,1000);
    ctx.fillStyle=palette.text;ctx.font='700 34px Manrope, sans-serif';ctx.fillText('RECODE',82,105);
    ctx.fillStyle=palette.accent;ctx.font='500 22px monospace';ctx.fillText('1.0  /  I WILL ATTEND',82,150);
    if(photo){try{const bitmap=await createImageBitmap(photo);ctx.save();ctx.beginPath();ctx.arc(790,440,235,0,Math.PI*2);ctx.clip();const scale=Math.max(470/bitmap.width,470/bitmap.height);const w=bitmap.width*scale,h=bitmap.height*scale;ctx.drawImage(bitmap,790-w/2,440-h/2,w,h);ctx.restore();bitmap.close();}catch{}}
    else{ctx.fillStyle=palette.accent;ctx.beginPath();ctx.arc(790,440,235,0,Math.PI*2);ctx.fill();ctx.fillStyle=palette.text;ctx.font='800 250px Manrope, sans-serif';ctx.fillText('R',700,530);}
    ctx.fillStyle=palette.accent;ctx.font='500 20px monospace';ctx.fillText('I’M SHOWING UP FOR',82,720);
    ctx.fillStyle=palette.text;ctx.font='800 78px Manrope, sans-serif';const words=form.full_name.trim().split(' ');let line='',y=830;for(const word of words){const test=line?line+' '+word:word;if(ctx.measureText(test).width>800){ctx.fillText(line,82,y);line=word;y+=90;}else line=test;}if(line)ctx.fillText(line,82,y);
    ctx.fillStyle=palette.muted;ctx.font='500 28px Manrope, sans-serif';ctx.fillText('A day to learn, build and become.',82,1035);
    ctx.fillStyle=palette.accent;ctx.font='500 24px monospace';ctx.fillText('11 DECEMBER 2026  ·  9:00 AM WAT',82,1160);
    ctx.fillStyle=palette.muted;ctx.font='500 18px monospace';ctx.fillText('REGISTRATION '+registrationCode,82,1210);
    ctx.fillStyle=palette.text;ctx.font='700 22px Manrope, sans-serif';ctx.fillText('RECODE YOUR FUTURE.',82,1280);
    canvas.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='recode-i-will-attend.png';a.click();URL.revokeObjectURL(url);},'image/png');
  }
  return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><div className="register-modal"><div className="register-head"><div><span className="section-kicker">RECODE / 1.0 — REGISTRATION</span><h2>{done?'You’re on the list.':'Make your move.'}</h2><p>{done?'Your application has been received and is awaiting organiser confirmation.':'Tell us a little about yourself. Your next chapter starts with one step.'}</p></div><button className="modal-close" onClick={onClose}><X/></button></div>
    {done?<div className="success-panel"><div className="success-icon"><Check size={28}/></div><h3>Welcome to Recode.</h3><p>We’ve received your details. Your registration code is <strong>{registrationCode}</strong>. Your personal event QR pass will be issued once an organiser confirms your place.</p><button className="button button-dark" onClick={()=>void downloadFlyer()}><Download size={16}/> Download my “I Will Attend” flyer</button><button className="under-link" onClick={onClose}>Back to the experience <ArrowRight size={16}/></button></div>:
    <form onSubmit={submit} className="registration-form"><div className="form-row"><label>Full name *<input required value={form.full_name} onChange={e=>update('full_name',e.target.value)} placeholder="Your full name"/></label><label>Email address *<input required type="email" value={form.email} onChange={e=>update('email',e.target.value)} placeholder="you@example.com"/></label></div><div className="form-row"><label>Phone number *<input required type="tel" value={form.phone} onChange={e=>update('phone',e.target.value)} placeholder="+234 800 000 0000"/></label><label>Department / field *<input required value={form.department} onChange={e=>update('department',e.target.value)} placeholder="e.g. Computer Science"/></label></div><label>Institution <span className="optional">OPTIONAL</span><input value={form.institution} onChange={e=>update('institution',e.target.value)} placeholder="School, organisation or community"/></label><div className="form-row"><label>Experience level *<select value={form.skill_level} onChange={e=>update('skill_level',e.target.value)}><option>Beginner</option><option>Some experience</option><option>Intermediate</option><option>Advanced</option></select></label><label>Primary learning track *<select required value={form.primary_skill_id} onChange={e=>update('primary_skill_id',e.target.value)}><option value="">Choose your focus</option>{skills.map(s=><option value={s.id} key={s.id}>{s.name}</option>)}</select></label></div><div className="skill-picker"><span className="field-title">Other interests <span className="optional">SELECT ALL THAT APPLY</span></span><div className="skill-chips">{skills.filter(s=>s.id!==form.primary_skill_id).map(s=><button type="button" className={otherSkills.includes(s.id)?'skill-chip selected':'skill-chip'} onClick={()=>toggle(s.id)} key={s.id}>{otherSkills.includes(s.id)&&<Check size={12}/>} {s.name}</button>)}</div></div><label>What do you hope to gain from Recode? *<textarea required rows={3} value={form.expectations} onChange={e=>update('expectations',e.target.value)} placeholder="Tell us what you’re excited to learn, create or discover..."/></label><label className="photo-upload"><Camera size={19}/><span><strong>Add a profile photo</strong><small>Optional · JPG, PNG or WebP · up to 5MB</small></span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>setPhoto(e.target.files?.[0]??null)}/><span className="upload-action">{photo?photo.name:'Choose photo'}</span></label><button className="button button-dark full" disabled={busy}>{busy?<><LoaderCircle className="spin"/> Sending your registration</>:'Complete registration'} {!busy&&<ArrowUpRight size={17}/>}</button><p className="form-privacy">Your information is used only to coordinate Recode 1.0 and your participation.</p></form>}
  </div></div>;
}

export default App;
