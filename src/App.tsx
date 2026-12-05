import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, CalendarDays, Check, ChevronDown, Clock3, Code2, Cpu, Layers3, Menu, QrCode, Sparkles, Users, X, Zap, Camera, LoaderCircle, LockKeyhole, Download, Instagram, Linkedin, Mail, MapPin, Monitor, Smartphone, Palette, BrainCircuit, BarChart3, ShieldCheck, Handshake, ExternalLink, Share2, Copy } from 'lucide-react';
import { supabase } from './lib/supabase';
import { createRecodeFlyerBlob, createRecodeMainFlyerBlob, type RecodeFlyerPartner } from './lib/recodeFlyer';
import SocialMediaIcons from './components/SocialMediaIcons';
const AdminWorkspace = lazy(() => import('./components/AdminWorkspace'));
const ParticipantAccount = lazy(() => import('./components/ParticipantAccount'));

type Skill = { id: string; name: string; category?: string };
type EventInfo = { id: string; name: string; starts_at: string; venue?: string | null; venue_address?: string | null; registration_open: boolean; flyer_theme?: string | null; social_links?: Record<string,string|null> | null; event_artwork_path?: string | null; main_flyer_path?: string | null; program_flyer_path?: string | null; partnership_flyer_path?: string | null };
type ProgrammeItem = { id:string; title:string; description:string|null; starts_at:string|null; ends_at:string|null; location:string|null };
type Speaker = { id:string; full_name:string; title:string|null; bio:string|null; photo_path:string|null };
type EventMedia = { id:string; title:string; alt_text:string; description:string|null; image_path:string; sort_order:number };
type Partner = { id:string; name:string; partner_type:string; tagline:string|null; description:string|null; logo_path:string|null; website_url:string|null; learning_url:string|null; referral_label:string|null; sponsor_tier:string; show_on_site:boolean; show_on_flyer:boolean; published:boolean; sort_order:number };
const fallbackSkills = ['AI Video Creation','Smartphone Graphic Design','Social Media Ads','Content Creation & Video Editing','Smartphone Web Development'];
const skillIcons = [Code2, Smartphone, Palette, Layers3, BrainCircuit, BarChart3, ShieldCheck, Cpu, Sparkles, Monitor, Zap];
const RECODE_AUTH_REDIRECT = 'https://recode1.vercel.app';
const WHATSAPP_GROUP_URL = 'https://chat.whatsapp.com/CYF7KV7Vzw1Bz7frlGEPo7';
const WHATSAPP_CONTACT_URL = 'https://wa.me/2348124820029?text='+encodeURIComponent('Hello RECODE team, I would like to discuss a partnership opportunity.');
const WHATSAPP_GROUP_CODE = 'CYF7KV7Vzw1Bz7frlGEPo7';
const whatsappIntentUrl = (packageName:string) => `intent://chat.whatsapp.com/${WHATSAPP_GROUP_CODE}#Intent;scheme=https;package=${packageName};S.browser_fallback_url=${encodeURIComponent(WHATSAPP_GROUP_URL)};end`;
const PARTNERSHIP_ACCOUNT = {number:'9030065895',bank:'OPay',name:'Innocent Chinonso Egwuoba'};
function PartnershipAccountDetails(){
  const [copied,setCopied]=useState(false);
  const copy=async()=>{
    const value=`Account number: ${PARTNERSHIP_ACCOUNT.number}\nBank: ${PARTNERSHIP_ACCOUNT.bank}\nAccount name: ${PARTNERSHIP_ACCOUNT.name}`;
    try{
      if(navigator.clipboard?.writeText) await navigator.clipboard.writeText(value);
      else {
        const field=document.createElement('textarea');field.value=value;field.style.position='fixed';field.style.opacity='0';document.body.appendChild(field);field.select();
        const success=document.execCommand('copy');field.remove();if(!success)throw new Error('Copy unavailable');
      }
      setCopied(true);window.setTimeout(()=>setCopied(false),2200);
    }catch{setCopied(false);}
  };
  return <div className="partnership-account-details">
    <div><span>SUPPORT RECODE</span><strong>{PARTNERSHIP_ACCOUNT.bank} · {PARTNERSHIP_ACCOUNT.number}</strong><small>{PARTNERSHIP_ACCOUNT.name}</small></div>
    <button type="button" onClick={()=>void copy()} aria-label="Copy partnership account details">{copied?<Check size={16}/>:<Copy size={16}/>} {copied?'Copied':'Copy details'}</button>
  </div>;
}
function WhatsAppChoiceModal({onClose}:{onClose:()=>void}){
  return <div className="modal-backdrop whatsapp-choice-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}>
    <section className="whatsapp-choice-modal" role="dialog" aria-modal="true" aria-labelledby="whatsapp-choice-title">
      <button className="modal-close" onClick={onClose} aria-label="Close"><X/></button>
      <span className="section-kicker">RECODE COMMUNITY</span><h2 id="whatsapp-choice-title">Choose your WhatsApp.</h2>
      <p>Both options open the same RECODE community invitation. Choose the app you prefer on this device.</p>
      <a className="whatsapp-choice-option" href={whatsappIntentUrl('com.whatsapp')}><span><strong>WhatsApp</strong><small>Open the standard WhatsApp app</small></span><ArrowUpRight size={18}/></a>
      <a className="whatsapp-choice-option" href={whatsappIntentUrl('com.whatsapp.w4b')}><span><strong>WhatsApp Business</strong><small>Open WhatsApp Business</small></span><ArrowUpRight size={18}/></a>
      <a className="whatsapp-choice-web" href={WHATSAPP_GROUP_URL} target="_blank" rel="noreferrer">Continue in browser instead</a>
    </section>
  </div>;
}

function useCountdown(target: string) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(timer); }, []);
  const diff = Math.max(0, new Date(target).getTime() - now);
  return { days: Math.floor(diff / 86400000), hours: Math.floor(diff / 3600000) % 24, minutes: Math.floor(diff / 60000) % 60, seconds: Math.floor(diff / 1000) % 60, passed: diff === 0 };
}

function App() {
  const isAdminRoute = window.location.pathname === '/admin' || window.location.pathname.startsWith('/admin/');
  const [menuOpen, setMenuOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(() => new URLSearchParams(window.location.search).get('register') === '1');
  const [whatsappChoiceOpen,setWhatsappChoiceOpen]=useState(false);
  const [flyerModal,setFlyerModal]=useState<'main'|'programme'|'partnership'|null>(null);
  const [adminOpen, setAdminOpen] = useState(window.location.pathname.startsWith('/admin'));
  const [eventInfo, setEventInfo] = useState<EventInfo | null>(null);
  const [mainFlyerBlob,setMainFlyerBlob]=useState<Blob|null>(null);
  const [mainFlyerPreviewUrl,setMainFlyerPreviewUrl]=useState('');
  const [skills, setSkills] = useState<Skill[]>(fallbackSkills.map((name, i) => ({ id: String(i), name })));
  const [programme,setProgramme]=useState<ProgrammeItem[]>([]);
  const [speakers,setSpeakers]=useState<Speaker[]>([]);
  const [eventMedia,setEventMedia]=useState<EventMedia[]>([]);
  const [partners,setPartners]=useState<Partner[]>([]);
  const [socialLinks,setSocialLinks]=useState<Record<string,string|null>>({});
  const [notice, setNotice] = useState('');
  const [adminEmail, setAdminEmail] = useState('okonkwonath1@gmail.com');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminRecovery, setAdminRecovery] = useState(false);
  const [adminPasswordConfirm, setAdminPasswordConfirm] = useState('');
  const [adminWorkspace, setAdminWorkspace] = useState(false);
  const closeAdminWorkspace = useCallback(() => { if (window.location.pathname.startsWith('/admin')) window.location.assign('/'); else setAdminWorkspace(false); }, []);
  const [adminBusy, setAdminBusy] = useState(false);
  const countdown = useCountdown(eventInfo?.starts_at ?? '2026-12-11T15:00:00+01:00');

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    let alive = true;
    Promise.all([
      supabase.from('recode_events').select('id,name,starts_at,venue,venue_address,registration_open,flyer_theme,social_links,event_artwork_path,main_flyer_path,program_flyer_path,partnership_flyer_path').eq('slug','recode-1-0').maybeSingle(),
      supabase.from('recode_skill_options').select('id,name,category').eq('active',true).order('sort_order'),
      supabase.from('recode_programme_items').select('id,title,description,starts_at,ends_at,location').eq('published',true).order('sort_order'),
      supabase.from('recode_speakers').select('id,full_name,title,bio,photo_path').eq('published',true).order('sort_order'),
    ]).then(async ([eventResult, skillResult, programmeResult, speakerResult]) => {
      if (!alive) return;
      if (eventResult.data) {
        setEventInfo(eventResult.data as EventInfo);
        setSocialLinks(eventResult.data.social_links ?? {});
        const { data: mediaData } = await client.from('recode_event_media').select('id,title,alt_text,description,image_path,sort_order').eq('event_id', eventResult.data.id).eq('published', true).order('sort_order');
        if (alive && mediaData) setEventMedia(mediaData as EventMedia[]);
        const { data: partnerData } = await client.from('recode_partners').select('id,name,partner_type,tagline,description,logo_path,website_url,learning_url,referral_label,sponsor_tier,show_on_site,show_on_flyer,published,sort_order').eq('event_id', eventResult.data.id).eq('published', true).or('show_on_site.eq.true,show_on_flyer.eq.true').order('sort_order');
        if (alive && partnerData) setPartners(partnerData as Partner[]);
      }
      if (skillResult.data?.length) setSkills(skillResult.data as Skill[]);
      if (programmeResult.data) setProgramme(programmeResult.data as ProgrammeItem[]);
      if (speakerResult.data) setSpeakers(speakerResult.data as Speaker[]);
    });
    return () => { alive = false; };
  }, []);

  useEffect(()=>{
    let active=true;
    if(!eventInfo){setMainFlyerBlob(null);return;}
    void createRecodeMainFlyerBlob({
      venue:eventInfo.venue_address||eventInfo.venue||'Mass Comm Department, Hall 2, UNIZIK, Awka',
      startsAt:eventInfo.starts_at,
      shareUrl:window.location.origin,
      skills:skills.map(skill=>skill.name).slice(0,5)
    }).then(blob=>{if(active)setMainFlyerBlob(blob);}).catch(()=>{if(active)setMainFlyerBlob(null);});
    return()=>{active=false;};
  },[eventInfo,skills]);

  useEffect(()=>{
    if(!mainFlyerBlob){setMainFlyerPreviewUrl('');return;}
    const url=URL.createObjectURL(mainFlyerBlob);
    setMainFlyerPreviewUrl(url);
    return()=>URL.revokeObjectURL(url);
  },[mainFlyerBlob]);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    let active = true;
    const hasRecoveryRedirect = () =>
      window.location.hash.includes('type=recovery') ||
      new URLSearchParams(window.location.search).get('type') === 'recovery';

    const openRecoveryScreen = (email?: string | null) => {
      if (window.location.pathname !== '/admin') {
        window.history.replaceState({}, '', '/admin' + window.location.search + window.location.hash);
      }
      setAdminRecovery(true);
      setAdminOpen(true);
      setAdminWorkspace(false);
      setAdminPassword('');
      setAdminPasswordConfirm('');
      if (email) setAdminEmail(email);
    };

    const recoveryRedirect = hasRecoveryRedirect();
    if (recoveryRedirect) {
      openRecoveryScreen();
      void client.auth.getUser().then(({ data }) => {
        if (active && data.user?.email) setAdminEmail(data.user.email);
      });
    }

    const { data: { subscription } } = client.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        openRecoveryScreen(session?.user?.email);
      }
    });

    if (isAdminRoute && !recoveryRedirect) {
      void (async () => {
        const { data: { session } } = await client.auth.getSession();
        if (!active || !session) return;
        const { data: { user }, error: userError } = await client.auth.getUser();
        if (!active || userError || !user) return;
        const { data: allowedAdmin, error: adminError } = await client
          .from('recode_admins').select('role').eq('user_id', user.id).maybeSingle();
        if (!active) return;
        if (allowedAdmin && !adminError) {
          setAdminOpen(false);
          setAdminWorkspace(true);
        } else {
          await client.auth.signOut();
          if (active) {
            setAdminOpen(true);
            setNotice('This account does not have administrator access.');
          }
        }
      })();
    }

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [isAdminRoute]);

  const eventDate = useMemo(() => new Date(eventInfo?.starts_at ?? '2026-12-11T15:00:00+01:00'), [eventInfo]);
  const dateLabel = new Intl.DateTimeFormat('en-NG', { weekday:'long', day:'numeric', month:'long', year:'numeric', timeZone:'Africa/Lagos' }).format(eventDate);
  const visiblePartners = useMemo(() => partners.filter(partner => partner.published && partner.show_on_site), [partners]);
  const flyerPartners = useMemo<RecodeFlyerPartner[]>(() => partners.filter(partner => partner.published && partner.show_on_flyer).slice(0,3).map(partner => ({ name:partner.name, sponsorTier:partner.sponsor_tier, logoUrl:partner.logo_path && supabase ? supabase.storage.from('recode-partner-logos').getPublicUrl(partner.logo_path).data.publicUrl : null })), [partners]);
  const openRegistration = () => { if (eventInfo && !eventInfo.registration_open) { setNotice('Registration is currently closed.'); return; } setRegisterOpen(true); };
  const downloadMainFlyer=()=>{
    if(!mainFlyerPreviewUrl)return;
    const link=document.createElement('a');link.href=mainFlyerPreviewUrl;link.download='recode-1-0-main-flyer.png';link.click();
  };
  const shareMainFlyer=async()=>{
    if(!mainFlyerBlob)return;
    const file=new File([mainFlyerBlob],'recode-1-0-main-flyer.png',{type:'image/png'});
    try{
      if(navigator.share&&navigator.canShare?.({files:[file]})){
        await navigator.share({title:'RECODE 1.0 — Main event flyer',text:'Join us for three days of practical digital skills at UNIZIK. Free entry.',url:window.location.origin,files:[file]});
      }else{
        downloadMainFlyer();
        setNotice('Your RECODE flyer has been downloaded. Share it with friends.');
      }
    }catch(error){
      if(error instanceof DOMException&&error.name==='AbortError')return;
      setNotice('Sharing is not available on this device. You can download the flyer instead.');
    }
  };
  if (window.location.pathname === '/my-registration') return <Suspense fallback={<div className="participant-account-page"><div className="account-loading">Opening your RECODE account…</div></div>}><ParticipantAccount skills={skills}/></Suspense>;
  if (window.location.pathname === '/partners') return <main className="partner-directory"><div className="partner-directory-glow" aria-hidden="true"/><div className="partner-directory-inner">
    <nav className="partner-directory-nav"><a className="account-back" href="/">← Back to RECODE</a><span>RECODE / 1.0 · OUR PARTNERS</span></nav>
    <section className="partner-directory-hero"><span className="section-kicker">THE PEOPLE POWERING POSSIBILITY</span><h1>Big ideas move<br/><em>better together.</em></h1><p>Meet the brands, people and learning communities helping more young creators turn curiosity into real-world capability.</p><div className="partner-directory-count"><strong>{visiblePartners.length.toString().padStart(2,'0')}</strong><span>PARTNERS IN THE RECODE COMMUNITY</span></div></section>
    {visiblePartners.length>0&&<div className="partner-directory-float" aria-label="Our partners"><div className="partner-directory-float-track">{[...visiblePartners,...visiblePartners].map((partner,index)=>{const logo=partner.logo_path&&supabase?supabase.storage.from('recode-partner-logos').getPublicUrl(partner.logo_path).data.publicUrl:null;return <span className="partner-float-mark" key={partner.id+'-'+index} title={partner.name}>{logo?<img src={logo} alt=""/>:<b>{partner.name.slice(0,2).toUpperCase()}</b>}</span>;})}</div></div>}
    <div className="partner-directory-grid">{visiblePartners.map(partner=>{const destination=partner.learning_url||partner.website_url;const card=<><div className="partner-directory-logo">{partner.logo_path&&supabase?<img src={supabase.storage.from('recode-partner-logos').getPublicUrl(partner.logo_path).data.publicUrl} alt={partner.name+" logo"}/>:<span>{partner.name.slice(0,2).toUpperCase()}</span>}</div><span className="partner-tier">{partner.sponsor_tier==='lead'?'LEAD PARTNER':partner.sponsor_tier==='gold'?'GOLD PARTNER':partner.sponsor_tier==='learning'?'LEARNING PARTNER':partner.sponsor_tier==='supporting'?'SUPPORTING PARTNER':'COMMUNITY PARTNER'}</span><h2>{partner.name}</h2>{partner.tagline&&<strong>{partner.tagline}</strong>}<p>{partner.description||'Supporting practical learning, access and opportunity through RECODE 1.0.'}</p>{destination&&<span className="partner-card-link">Explore partner <ArrowUpRight size={15}/></span>}</>;return destination?<a className="partner-directory-card" href={destination} target="_blank" rel="noreferrer" key={partner.id}>{card}</a>:<article className="partner-directory-card" key={partner.id}>{card}</article>;})}</div>
    {!visiblePartners.length&&<div className="partner-directory-empty"><Handshake size={30}/><h2>New collaborations are taking shape.</h2><p>Partner logos and details will appear here as they are confirmed. We welcome brands, individuals and communities helping people learn and build.</p></div>}
    <section className="partner-directory-cta"><span className="section-kicker">BUILD WITH US</span><h2>Make room for<br/><em>what’s possible.</em></h2><p>Partner with RECODE to equip learners, share opportunities and connect emerging talent to the next step.</p><a href={WHATSAPP_CONTACT_URL} target="_blank" rel="noreferrer">Become a partner on WhatsApp <ArrowUpRight size={16}/></a></section>
    <footer className="partner-directory-footer"><a href="/">RECODE 1.0 · LOFCAF UNIZIK</a><SocialMediaIcons links={socialLinks}/></footer>
  </div></main>;

  async function requestAdminPasswordReset() {
    if (!supabase) {
      setNotice('Password recovery is temporarily unavailable. Please try again shortly.');
      return;
    }
    const email = adminEmail.trim().toLowerCase();
    if (!email) {
      setNotice('Enter the administrator email address first.');
      return;
    }
    setAdminBusy(true);
    setNotice('');
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: RECODE_AUTH_REDIRECT + '/admin'
    });
    setAdminBusy(false);
    if (error) {
      const message = error.message.toLowerCase().includes('rate limit')
        ? 'A reset email was recently requested. Wait a little before requesting another, then check your inbox and spam folder.'
        : 'We could not send the reset email: ' + error.message;
      setNotice(message);
      return;
    }
    setNotice('Password reset email requested for ' + email + '. Open the newest message and use the link to choose your password. Check Spam or Promotions if it is not in your inbox.');
  }

  async function handleAdminLogin(e: FormEvent) {
    e.preventDefault();
    if (!supabase) { setNotice('Administrator sign-in is temporarily unavailable. Please try again shortly.'); return; }
    const email = adminEmail.trim().toLowerCase();
    setAdminBusy(true);

    if (adminRecovery) {
      if (adminPassword.length < 8) {
        setAdminBusy(false);
        setNotice('Choose a password with at least 8 characters.');
        return;
      }
      if (adminPassword !== adminPasswordConfirm) {
        setAdminBusy(false);
        setNotice('The new passwords do not match.');
        return;
      }
      const { error } = await supabase.auth.updateUser({ password: adminPassword });
      if (error) {
        setAdminBusy(false);
        setNotice('We could not update your password: ' + error.message + '. Request a fresh reset email and open the newest link.');
        return;
      }
      await supabase.auth.signOut();
      setAdminBusy(false);
      setAdminRecovery(false);
      setAdminPassword('');
      setAdminPasswordConfirm('');
      setNotice('Your password has been updated. Sign in with your new password.');
      return;
    }



    const { error } = await supabase.auth.signInWithPassword({ email, password: adminPassword });
    if (error) {
      setAdminBusy(false);
      const message = error.message.toLowerCase().includes('invalid login')
        ? 'Email or password is incorrect. Use “Forgot password?” to reset it.'
        : 'We could not sign you in. Check your details and try again.';
      setNotice(message);
      return;
    }

    if (email === 'emelieokonkwo16@gmail.com') {
      await supabase.rpc('bootstrap_recode_owner');
    }
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      await supabase.auth.signOut();
      setAdminBusy(false);
      setNotice('We could not verify your sign-in. Please try again.');
      return;
    }
    const { data: allowedAdmin, error: adminError } = await supabase
      .from('recode_admins').select('role').eq('user_id', user.id).maybeSingle();
    setAdminBusy(false);
    if (adminError || !allowedAdmin) {
      await supabase.auth.signOut();
      setNotice('This account does not have administrator access.');
      return;
    }
    setAdminOpen(false);
    setAdminWorkspace(true);
  }

  return <div className="site-shell">
    {!isAdminRoute && <>
    <header className="topbar">
      <a className="brand recode-brand" href="#home" aria-label="Recode 1.0 home"><img className="church-logo" src="/cot-family-logo.png" alt="Church of Transformation family logo"/><span className="brand-name">RECODE <small>1.0</small><i>LOFCAF · UNIZIK</i></span></a>
      <nav className={menuOpen ? 'nav-links open' : 'nav-links'}>
        <a href="#experience" onClick={() => setMenuOpen(false)}>The experience</a>
        <a href="#tracks" onClick={() => setMenuOpen(false)}>Skill areas</a>
        <a href="#schedule" onClick={() => setMenuOpen(false)}>Programme</a>
        <a href="/my-registration" onClick={() => setMenuOpen(false)}>My registration</a>
        <a href="#partners" onClick={() => setMenuOpen(false)}>Partners</a>
        <button className="nav-cta" onClick={() => { openRegistration(); setMenuOpen(false); }}>Secure your spot <ArrowUpRight size={16}/></button>
      </nav>
      <a className="topbar-account-link" href="/my-registration">My registration</a>
      <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">{menuOpen ? <X/> : <Menu/>}</button>
    </header>

    <main id="home">
      <section className="hero">
        <div className="hero-grain"></div>
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot"></span> LIFE OF FAITH CAMPUS FELLOWSHIP · UNIZIK</div>
          <h1>Three days.<br/><em>Real skills.</em><br/><span>All free.</span></h1>
          <p className="hero-intro">RECODE 1.0 is three days of intensive, practical digital skills training—hosted by Life of Faith Campus Fellowship, UNIZIK. If you're in and around UNIZIK, this opportunity is for you. Everything is completely FREE.</p>
          <div className="hero-actions"><button className="button button-light" onClick={openRegistration}>Register free <ArrowUpRight size={18}/></button><button type="button" className="text-link hero-whatsapp-trigger" onClick={()=>setWhatsappChoiceOpen(true)}>Join WhatsApp group <ArrowUpRight size={15}/></button></div>
          <div className="hero-meta"><span><CalendarDays size={15}/>11–13 December 2026</span><span><MapPin size={15}/>Mass Comm Department, Hall 2, UNIZIK</span></div>
        </div>
        <div className="hero-art" aria-label="Abstract 3D creative technology artwork">
          <div className="orbit orbit-one"></div><div className="orbit orbit-two"></div>
          <div className="art-core"><span className="core-r">R</span><span className="core-dot"></span></div>
          <div className="float-card card-code"><span className="mini-label">BUILD</span><Code2 size={25}/><span>Ideas into impact</span></div>
          <div className="float-card card-ai"><span className="mini-label">EXPLORE</span><BrainCircuit size={25}/><span>What's next?</span></div>
          <div className="art-index">RC / 001<br/><span>EST. 2026</span></div>
          <div className="art-caption">LEARN IT.<br/>CREATE IT.<br/>RECODE IT.</div>
        </div>
        <div className="hero-bottom"><span>SCROLL TO DISCOVER</span><div className="scroll-line"></div><span>01 — 04</span></div>
      </section>

      <section className="countdown-section">
        <div><span className="section-kicker">11 — 13 DECEMBER 2026</span><h2>Three days to<br/>level up.</h2></div>
        <div className="countdown-grid">{[['DAYS',countdown.days],['HOURS',countdown.hours],['MINUTES',countdown.minutes],['SECONDS',countdown.seconds]].map(([label,value])=><div className="count-unit" key={label}><strong>{String(value).padStart(2,'0')}</strong><span>{label}</span></div>)}</div>
        <div className="count-note"><span className="live-dot"></span> {countdown.passed ? 'RECODE 1.0 is underway' : 'Your next skill is closer than you think.'} · FREE ENTRY</div>
      </section>

      {eventInfo && (eventInfo.main_flyer_path || mainFlyerPreviewUrl || eventInfo.program_flyer_path || eventInfo.partnership_flyer_path) && supabase && <section className="flyer-showcase-section section-pad" aria-labelledby="flyer-showcase-title">
        <div className="flyer-showcase-heading">
          <span className="section-kicker">RECODE 1.0 · EVENT INFORMATION</span>
          <h2 id="flyer-showcase-title">Event flyers &amp; details.</h2>
          <p>Open the main invitation, event programme or partnership details.</p>
        </div>
        <div className="flyer-showcase-grid">
          {(eventInfo.main_flyer_path || mainFlyerPreviewUrl) && <article className="flyer-showcase-card main-shareable-flyer-card">
            <div className="flyer-showcase-card-heading"><span>SHARE THE INVITATION</span><h3>Main event flyer</h3><p>Share the official RECODE invitation.</p></div>
            <button type="button" className="flyer-showcase-image main-shareable-flyer" onClick={()=>setFlyerModal('main')} aria-label="Open the main RECODE event flyer">
              <img src={eventInfo.main_flyer_path?supabase.storage.from('recode-event-media').getPublicUrl(eventInfo.main_flyer_path).data.publicUrl:mainFlyerPreviewUrl} alt="Main RECODE 1.0 event flyer"/>
              <span>Open main flyer <ArrowUpRight size={15}/></span>
            </button>
          </article>}
          {eventInfo.program_flyer_path && <article className="flyer-showcase-card">
            <div className="flyer-showcase-card-heading"><span>FOR ATTENDEES</span><h3>Official event programme</h3><p>See what's planned across the three days and get the details you need.</p></div>
            <button type="button" className="flyer-showcase-image programme" onClick={()=>setFlyerModal('programme')} aria-label="View the official RECODE event programme">
              <img src={supabase.storage.from('recode-event-media').getPublicUrl(eventInfo.program_flyer_path).data.publicUrl} alt="Official RECODE 1.0 event programme"/>
              <span>View programme <ArrowUpRight size={15}/></span>
            </button>
          </article>}
          {eventInfo.partnership_flyer_path && <article className="flyer-showcase-card">
            <div className="flyer-showcase-card-heading"><span>FOR ORGANISATIONS & SUPPORTERS</span><h3>Partnership opportunities</h3><p>Find out how your organisation or community can be part of RECODE 1.0.</p></div>
            <button type="button" className="flyer-showcase-image partnership" onClick={()=>setFlyerModal('partnership')} aria-label="Explore RECODE partnership opportunities">
              <img src={supabase.storage.from('recode-event-media').getPublicUrl(eventInfo.partnership_flyer_path).data.publicUrl} alt="RECODE 1.0 partnership opportunities"/>
              <span>Explore partnerships <ArrowUpRight size={15}/></span>
            </button>
          </article>}
        </div>
      </section>}

      <section className="main-event-flyer-section section-pad" aria-labelledby="main-event-flyer-title">
        <div className="main-event-flyer-layout">
          <div className="main-event-flyer-copy">
            <span className="section-kicker">RECODE 1.0 · 11—13 DECEMBER 2026</span>
            <h2 id="main-event-flyer-title">Three days.<br/><em>Real skills.</em><br/><span>All free.</span></h2>
            <p>Make room for new ideas, practical digital skills and people who are ready to build. Join us at UNIZIK for three days of hands-on learning.</p>
            <div className="main-event-flyer-facts">
              <span><CalendarDays size={16}/> Friday 11 – Sunday 13 December 2026</span>
              <span><MapPin size={16}/> Mass Comm Department, Hall 2 · UNIZIK, Awka</span>
              <strong>FREE ENTRY</strong>
            </div>
            <button className="button button-light" onClick={openRegistration}>Register for free <ArrowUpRight size={18}/></button>
          </div>
          <div className="main-event-flyer-visual">
            {eventInfo?.event_artwork_path && supabase ? <figure className="main-event-flyer-original"><img src={supabase.storage.from('recode-event-media').getPublicUrl(eventInfo.event_artwork_path).data.publicUrl} alt="RECODE 1.0 event artwork"/></figure> : (
              <div className="main-event-flyer-artwork" aria-label="RECODE 1.0 event details">
                <div className="main-flyer-brand"><img src="/cot-family-logo.png" alt="Life of Faith Campus Fellowship"/><span>LIFE OF FAITH CAMPUS FELLOWSHIP<br/><strong>UNIZIK · AWKA</strong></span></div>
                <div className="main-flyer-title"><span>LEARN · CREATE · GROW</span><strong>RECODE<em>1.0</em></strong><b>THREE DAYS. REAL SKILLS.</b></div>
                <div className="main-flyer-date"><strong>11—13</strong><span>DECEMBER 2026</span></div>
                <div className="main-flyer-bottom"><span>FREE ENTRY</span><strong>MASS COMM DEPARTMENT · HALL 2 · UNIZIK</strong><small>YOUR NEXT CHAPTER STARTS HERE.</small></div>
                <span className="main-flyer-orbit" aria-hidden="true"></span><span className="main-flyer-orbit main-flyer-orbit-two" aria-hidden="true"></span>
              </div>
            )}
          </div>
        </div>
      </section>





      <section className="intro-section section-pad" id="experience">
        <div className="section-kicker">01 / HOSTED BY LOFCAF · UNIZIK</div>
        <div className="intro-grid"><h2>Opportunity<br/>for <em>everyone.</em></h2><div className="intro-copy"><p className="large-copy">Don't miss out if you're in and around UNIZIK. Everything is coming to you—all free.</p><p>Life of Faith Campus Fellowship, UNIZIK (LOFCAF), is bringing practical digital skills training to campus. Come ready to learn, practise, ask questions and connect with people who are building. No bootcamp fee. No paid entry.</p><button type="button" onClick={()=>setWhatsappChoiceOpen(true)} className="under-link">Join the WhatsApp community <ArrowUpRight size={16}/></button></div></div>
        <div className="experience-image"><div className="image-overlay"></div><div className="image-label"><span>LIFE OF FAITH CAMPUS FELLOWSHIP</span><strong>Learn together.<br/>Grow together.</strong></div><div className="image-stamp">LOFCAF<br/>UNIZIK</div></div>
      </section>

      <section className="tracks-section section-pad" id="tracks">
        <div className="section-head"><div><div className="section-kicker">02 / WHAT YOU'LL LEARN</div><h2>Explore the skills.<br/><em>Find your direction.</em></h2></div><p>Register for RECODE first, then tell us which skill areas interest you. Choose a preferred area, select several interests or decide later.</p></div>
        <div className="track-grid">{skills.slice(0,8).map((skill,i)=>{const Icon=skillIcons[i%skillIcons.length];return <button className="track-card" key={skill.id} onClick={openRegistration}><span className="track-number">0{i+1}</span><Icon size={27} strokeWidth={1.5}/><strong>{skill.name}</strong><span className="track-arrow"><ArrowUpRight size={18}/></span></button>})}</div>
        <div className="tracks-foot"><span>ALL TRAINING IS FREE.</span><button className="button button-dark" onClick={openRegistration}>Register for free <ArrowRight size={17}/></button></div>
      </section>

      <section className="manifesto-section">
        <div className="manifesto-orb"></div><div className="section-kicker">03 / WHY YOU SHOULD BE THERE</div>
        <h2>Learn something.<br/><em>Build something.</em></h2>
        <div className="outcome-grid"><div><span>01</span><strong>Hands-on training</strong><p>Learn by doing with practical sessions—not just theory.</p></div><div><span>02</span><strong>Smartphone-first skills</strong><p>Explore creative and digital tools you can use right from your phone.</p></div><div><span>03</span><strong>Completely free</strong><p>Three days of learning at no cost, hosted for the UNIZIK campus community.</p></div></div>
      </section>

      <section className="schedule-section section-pad" id="schedule">
        <div className="section-kicker">04 / THREE DAYS ON CAMPUS</div><div className="schedule-layout"><div><h2>11—13<br/>December <em>2026.</em></h2><p>Three days of intensive practical training. Friday begins at 3PM; Saturday has morning and afternoon sessions; Sunday resumes at 3PM.</p><button className="button button-dark" onClick={openRegistration}>Reserve your free place <ArrowUpRight size={17}/></button></div><div className="event-ticket"><div className="ticket-top"><span>RECODE / 1.0</span><span>ADMIT ONE</span></div><div className="ticket-date">{new Intl.DateTimeFormat('en-NG',{day:'2-digit',timeZone:'Africa/Lagos'}).format(eventDate)}<span>{new Intl.DateTimeFormat('en-NG',{month:'short',timeZone:'Africa/Lagos'}).format(eventDate).toUpperCase()}</span></div><div className="ticket-bottom"><div><span>DATE</span><strong>11–13 DEC 2026</strong></div><div><span>TIME</span><strong>FRI 3PM · SAT 9AM & 3PM · SUN 3PM</strong></div><div><span>LOCATION</span><strong>MASS COMM DEPT, HALL 2, UNIZIK</strong></div></div><div className="ticket-barcode">|||| || ||| || |||| | ||| ||</div></div></div>
        {programme.length>0&&<div className="programme-list">{programme.map((item,i)=><article className="programme-row" key={item.id}><span>{String(i+1).padStart(2,'0')}</span><div><strong>{item.title}</strong><p>{item.description}</p></div><time>{item.starts_at?new Intl.DateTimeFormat('en-NG',{hour:'numeric',minute:'2-digit',timeZone:'Africa/Lagos'}).format(new Date(item.starts_at)):'Time TBA'}{item.ends_at?' – '+new Intl.DateTimeFormat('en-NG',{hour:'numeric',minute:'2-digit',timeZone:'Africa/Lagos'}).format(new Date(item.ends_at)):''}{item.location?' · '+item.location:''}</time></article>)}</div>}
      </section>
      <section className="speakers-section section-pad"><div className="section-kicker">05 / MEET YOUR FACILITATORS</div><div className="speakers-heading"><h2>Learn from<br/><em>the people doing it.</em></h2><p>Four practitioners bringing their knowledge and practical experience to the RECODE 1.0 classroom.</p></div>{speakers.length? <div className="speaker-grid">{speakers.map((s,i)=><article className="speaker-card" key={s.id}><div className="speaker-portrait">{s.photo_path&&supabase?<img src={supabase.storage.from('recode-event-media').getPublicUrl(s.photo_path).data.publicUrl} alt={s.full_name}/>:<div className="speaker-portrait-placeholder"><span>{s.full_name.trim().split(/\s+/).slice(0,2).map(n=>n[0]).join('').toUpperCase()}</span><small>PORTRAIT<br/>COMING SOON</small></div>}</div><div className="speaker-details"><span className="speaker-index">FACILITATOR 0{i+1}</span><strong>{s.full_name}</strong><span>{s.title||'Facilitator'}</span><p>{s.bio}</p></div></article>)}</div>:<div className="speaker-coming">Our facilitators will be introduced here soon.</div>}</section>

      <section className="gallery-section section-pad"><div className="section-kicker">06 / THE RECODE PHOTO WALL</div><div className="gallery-heading"><div><h2>More than a<br/><em>classroom.</em></h2><p>Moments, people and practical learning from the RECODE community.</p></div><span>RECODE 1.0 · UNIZIK</span></div>{eventMedia.length?<div className="event-gallery">{eventMedia.map((photo,i)=><figure className={'event-photo event-photo-'+(i%3)} key={photo.id}><img src={supabase?.storage.from('recode-event-media').getPublicUrl(photo.image_path).data.publicUrl} alt={photo.alt_text}/><figcaption><strong>{photo.title}</strong>{photo.description&&<span>{photo.description}</span>}</figcaption></figure>)}</div>:<div className="gallery-empty"><div className="gallery-empty-mark"><Camera size={34}/><span>RC / 1.0</span></div><div><strong>A look inside the experience.</strong><p>Photos and moments from the event will appear here soon.</p></div></div>}</section>

      <section id="partners" className="partners-section section-pad">
        <div className="section-kicker">07 / OUR PARTNERS</div>
        <div className="partners-heading"><div><h2>Better together.<br/><em>Building what’s next.</em></h2><p>Meet the people and organisations helping make practical digital learning and new opportunities possible.</p></div><a className="partner-inquiry-link" href={WHATSAPP_CONTACT_URL} target="_blank" rel="noreferrer">Partner with us on WhatsApp <ArrowUpRight size={16}/></a></div>
        {visiblePartners.length>0?<div className="partner-collective-panel"><div className="partner-collective" aria-label="RECODE partners">{visiblePartners.map(partner=>{const destination=partner.learning_url||partner.website_url;const mark=<><span className="partner-collective-logo">{partner.logo_path&&supabase?<img src={supabase.storage.from('recode-partner-logos').getPublicUrl(partner.logo_path).data.publicUrl} alt=""/>:<b>{partner.name.slice(0,2).toUpperCase()}</b>}</span><span className="partner-collective-name">{partner.name}</span></>;return destination?<a className="partner-collective-item" key={partner.id} href={destination} title={partner.name} aria-label={'Explore '+partner.name} target="_blank" rel="noreferrer">{mark}</a>:<div className="partner-collective-item" key={partner.id}>{mark}</div>;})}</div></div>:<div className="partners-empty"><Handshake size={26}/><strong>We’re welcoming new partners.</strong><p>Brands, individuals and learning communities are invited to help make practical learning and new opportunities possible.</p><a href={WHATSAPP_CONTACT_URL} target="_blank" rel="noreferrer">Message us on WhatsApp <ArrowUpRight size={15}/></a></div>}
        {visiblePartners.length>0&&<div className="partner-show-all"><a href="/partners">Meet our partners <ArrowUpRight size={16}/></a></div>}
        <div className="partner-opportunity-card">
          <div className="partner-opportunity-copy">
            <span className="section-kicker">LET’S BUILD TOGETHER</span>
            <h3>Help more young people turn ideas into skills.</h3>
            <p>Support practical learning, share opportunities and help emerging talent take their next step.</p>
            <PartnershipAccountDetails/>
            <a href={WHATSAPP_CONTACT_URL} target="_blank" rel="noreferrer">Talk to us on WhatsApp <ArrowUpRight size={16}/></a>
          </div>
          <div className="partner-opportunity-mark" aria-hidden="true"><span>RECODE</span><strong>BETTER<br/>TOGETHER.</strong><small>LEARN · CREATE · GROW</small></div>
        </div>
        <PartnershipAccountDetails/>
      </section>
      <section className="contact-section section-pad"><div className="section-kicker">08 / JOIN THE COMMUNITY</div><div className="contact-grid"><div><h2>Let's <em>RECODE.</em></h2><p>Register for your free place, join the WhatsApp community and share this opportunity with someone around UNIZIK.</p><button className="button button-dark" type="button" onClick={()=>setWhatsappChoiceOpen(true)}>Join WhatsApp group <ArrowUpRight size={17}/></button></div><div className="contact-details"><span>VENUE</span><strong>Mass Comm Department, Hall 2 (Upstairs), beside Management Sciences, UNIZIK Awka.</strong><span>FOR INQUIRIES</span><a href="tel:08124820029">08124820029</a><a href="tel:09129057842">09129057842</a><span>HOST</span><strong>Life of Faith Campus Fellowship, UNIZIK (LOFCAF)</strong></div></div></section>
      <section className="final-cta"><div className="section-kicker">11—13 DECEMBER 2026 · FREE ENTRY</div><h2>Don't just watch.<br/><em>Come and learn.</em></h2><p>Don't miss out if you're in and around UNIZIK. Everything is coming to you—all free.</p><button className="button button-light" onClick={openRegistration}>Register for free <ArrowUpRight size={18}/></button><span className="cta-ghost">R.</span></section>
    </main>

    <footer className="footer"><a className="brand brand-footer" href="#home"><img className="church-logo" src="/cot-family-logo.png" alt="Church logo"/><span className="brand-name">RECODE <small>1.0</small><i>HOSTED BY LOFCAF · UNIZIK</i></span></a><span>LEARN. CREATE. RECODE.</span><div><a href="tel:08124820029">08124820029</a><a href="tel:09129057842">09129057842</a></div><SocialMediaIcons links={socialLinks}/><small>© 2026 RECODE 1.0 · LIFE OF FAITH CAMPUS FELLOWSHIP, UNIZIK.</small></footer>
    </>}

    {flyerModal && supabase && eventInfo && <div className="modal-backdrop flyer-view-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setFlyerModal(null);}}>
      <section className="flyer-view-modal" role="dialog" aria-modal="true" aria-labelledby="flyer-view-title">
        <header><div><span className="section-kicker">RECODE 1.0 · EVENT INFORMATION</span><h2 id="flyer-view-title">{flyerModal==='programme'?'Official event programme':flyerModal==='main'?'Main event flyer':'Partnership opportunities'}</h2></div><button className="modal-close" onClick={()=>setFlyerModal(null)} aria-label="Close flyer"><X/></button></header>
        <div className="flyer-view-image"><img src={flyerModal==='main'&&!eventInfo.main_flyer_path?mainFlyerPreviewUrl:supabase.storage.from('recode-event-media').getPublicUrl(flyerModal==='programme'?eventInfo.program_flyer_path||'':flyerModal==='main'?eventInfo.main_flyer_path||'':eventInfo.partnership_flyer_path||'').data.publicUrl} alt={flyerModal==='programme'?'Official RECODE event programme':flyerModal==='main'?'Main RECODE 1.0 event flyer':'RECODE partnership opportunities flyer'}/></div>
        {flyerModal==='main'&&<div className="flyer-view-main-actions">{eventInfo.main_flyer_path?<a className="button button-dark" href={supabase.storage.from('recode-event-media').getPublicUrl(eventInfo.main_flyer_path).data.publicUrl} target="_blank" rel="noreferrer">Open main flyer <ArrowUpRight size={16}/></a>:<><button type="button" className="button button-dark" onClick={()=>void shareMainFlyer()}><Share2 size={16}/> Share flyer</button><button type="button" className="export-btn" onClick={downloadMainFlyer}><Download size={16}/> Download flyer</button></>}</div>}
        {flyerModal==='partnership'&&<div className="flyer-view-partnership-actions"><PartnershipAccountDetails/><a className="button button-dark" href={WHATSAPP_CONTACT_URL} target="_blank" rel="noreferrer">Talk to us on WhatsApp <ArrowUpRight size={17}/></a></div>}
      </section>
    </div>}
    {whatsappChoiceOpen&&<WhatsAppChoiceModal onClose={()=>setWhatsappChoiceOpen(false)}/>}
    {adminWorkspace && <Suspense fallback={<div className="admin-workspace"><div className="admin-loading">Opening organiser workspace…</div></div>}><AdminWorkspace onClose={closeAdminWorkspace} onNotice={setNotice}/></Suspense>}
    {registerOpen && <RegistrationModal skills={skills} eventInfo={eventInfo} flyerPartners={flyerPartners} onClose={()=>setRegisterOpen(false)} onNotice={setNotice}/>}
    {adminOpen && <div className={isAdminRoute ? 'admin-route-screen' : 'modal-backdrop'} onMouseDown={e=>{if(!isAdminRoute&&e.target===e.currentTarget)setAdminOpen(false)}}><form className={isAdminRoute ? 'admin-modal admin-route-card' : 'admin-modal'} onSubmit={handleAdminLogin}>{!isAdminRoute && <button type="button" className="modal-close" onClick={()=>setAdminOpen(false)}><X/></button>}<span className="section-kicker">RECODE / ADMIN</span><LockKeyhole size={30}/><h2>{adminRecovery?'Choose a new password.':'Welcome back.'}</h2><p>{adminRecovery?'Choose a new password for your administrator account.':'Sign in to manage registrations and programme activities.'}</p><label>Email address<input type="email" required disabled={adminRecovery} value={adminEmail} onChange={e=>setAdminEmail(e.target.value)} placeholder="you@example.com"/></label><label>{adminRecovery?'New password':'Password'}<input type="password" required minLength={8} value={adminPassword} onChange={e=>setAdminPassword(e.target.value)} placeholder={adminRecovery?'At least 8 characters':'Your password'}/></label>{adminRecovery&&<label>Confirm new password<input type="password" required minLength={8} value={adminPasswordConfirm} onChange={e=>setAdminPasswordConfirm(e.target.value)} placeholder="Enter the new password again"/></label>}<button className="button button-dark full" disabled={adminBusy}>{adminBusy?<LoaderCircle className="spin"/>:adminRecovery?'Update password':'Sign in'} <ArrowRight size={16}/></button>{!adminRecovery&&<button type="button" className="admin-toggle" disabled={adminBusy} onClick={()=>void requestAdminPasswordReset()}>Forgot your password? Send a reset link</button>}</form></div>}
    {notice && <div className="toast" role="status">{notice}<button onClick={()=>setNotice('')}><X size={15}/></button></div>}
  </div>;
}

function RegistrationModal({skills,eventInfo,flyerPartners,onClose,onNotice}:{skills:Skill[];eventInfo:EventInfo|null;flyerPartners:RecodeFlyerPartner[];onClose:()=>void;onNotice:(s:string)=>void}) {
  const [form,setForm]=useState({full_name:'',email:'',password:'',phone:'',department:'',institution:'',skill_level:'Beginner',primary_skill_id:'',expectations:''});
  const [otherSkills,setOtherSkills]=useState<string[]>([]);
  const [photo,setPhoto]=useState<File|null>(null);
  const [photoPreview,setPhotoPreview]=useState<string|null>(null);
  const [busy,setBusy]=useState(false);
  const [done,setDone]=useState(false);
  const [registrationCode,setRegistrationCode]=useState('');
  const [flyerBlob,setFlyerBlob]=useState<Blob|null>(null);
  const [flyerPreparing,setFlyerPreparing]=useState(false);
  useEffect(()=>{
    if(!photo){setPhotoPreview(null);return;}
    const url=URL.createObjectURL(photo);
    setPhotoPreview(url);
    return()=>URL.revokeObjectURL(url);
  },[photo]);
  const update=(key:string,value:string)=>setForm(old=>({...old,[key]:value}));
  const toggle=(id:string)=>setOtherSkills(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);
  async function submit(e:FormEvent) {
    e.preventDefault();
    if(!supabase){onNotice('The registration service is being connected. Please check back shortly.');return;}
    if(!photo){onNotice('Please add your profile photo. It will appear in full on your personalised RECODE flyer.');return;}
    const institution=form.institution.trim();
    if(institution.length<2||institution.length>160){onNotice('Enter your institution (2–160 characters).');return;}
    if(photo.size>5*1024*1024||!['image/jpeg','image/png','image/webp'].includes(photo.type)){onNotice('Choose a JPG, PNG or WebP photo under 5MB.');return;}
    if(form.password.length<8){onNotice('Choose a password with at least 8 characters.');return;}
    setBusy(true);
    const {data:accountData,error:accountError}=await supabase.functions.invoke('recode-register-account',{body:{email:form.email,password:form.password}});
    if(accountError||!accountData?.success){setBusy(false);onNotice(accountData?.error||'Your account could not be created. Please try again.');return;}
    const {error:loginError}=await supabase.auth.signInWithPassword({email:form.email.trim().toLowerCase(),password:form.password});
    if(loginError){setBusy(false);onNotice('Your account exists, but we could not sign you in. Check your password and try again.');return;}
    let photoPath:string|null=null;
    if(photo){
      const safeName=photo.name.replace(/[^a-zA-Z0-9.-]/g,'-');
      photoPath='participants/'+crypto.randomUUID()+'-'+safeName;
      const {error:uploadError}=await supabase.storage.from('recode-profile-photos').upload(photoPath,photo,{upsert:false,contentType:photo.type});
      if(uploadError){setBusy(false);onNotice('Photo upload failed. Your account is ready; submit again to retry the upload and complete your registration.');return;}
    }
    const {data,error}=await supabase.rpc('register_recode_participant',{
      p_full_name:form.full_name,p_email:form.email,p_phone:form.phone,p_department:form.department,
      p_institution:form.institution,p_skill_level:form.skill_level,p_primary_skill_id:form.primary_skill_id||null,
      p_other_skill_ids:otherSkills,p_expectations:form.expectations,p_photo_path:photoPath
    });
    setBusy(false);
    if(error||!data?.success){onNotice(data?.error||error?.message||'Registration could not be completed. Please try again.');return;}
    setRegistrationCode(data.registration_code||'');setDone(true);
  }
  useEffect(()=>{
    if(!done)return;
    let active=true;
    setFlyerPreparing(true);
    void createRecodeFlyerBlob({
      fullName:form.full_name,
      venue:eventInfo?.venue_address||eventInfo?.venue||'Mass Comm Department, Hall 2, UNIZIK',
      startsAt:eventInfo?.starts_at||'2026-12-11T15:00:00+01:00',
      photo,
      partners:flyerPartners
    }).then(blob=>{if(active)setFlyerBlob(blob);}).catch(()=>{if(active)onNotice('Your “Count Me In” event flyer could not be prepared. Please try again.');}).finally(()=>{if(active)setFlyerPreparing(false);});
    return()=>{active=false;};
  },[done,form.full_name,eventInfo,onNotice,photo,flyerPartners]);

  const downloadFlyer=()=>{
    if(!flyerBlob)return;
    const url=URL.createObjectURL(flyerBlob);
    const a=document.createElement('a');a.href=url;a.download='recode-count-me-in.png';a.click();
    URL.revokeObjectURL(url);
  };

  const shareFlyer=async()=>{
    setFlyerPreparing(true);
    try{
      const shareUrl=window.location.origin;
      const currentFlyer=await createRecodeFlyerBlob({
        fullName:form.full_name,
        venue:eventInfo?.venue_address||eventInfo?.venue||'Mass Comm Department, Hall 2, UNIZIK, Awka',
        startsAt:eventInfo?.starts_at||'2026-12-11T15:00:00+01:00',
        photo,
        partners:flyerPartners,
        shareUrl
      });
      setFlyerBlob(currentFlyer);
      const file=new File([currentFlyer],'recode-i-will-attend.png',{type:'image/png'});
      const shareData={title:'I Will Attend — RECODE 1.0',text:'I’m attending RECODE 1.0 at UNIZIK — three days of practical digital skills training, completely free. Join me: '+shareUrl,url:shareUrl};
      if(navigator.share&&navigator.canShare?.({files:[file]})){
        await navigator.share({...shareData,files:[file]});
      }else if(navigator.share){
        await navigator.share(shareData);
      }else if(navigator.clipboard){
        await navigator.clipboard.writeText(shareUrl);
        onNotice('Your current RECODE link has been copied. Download the flyer to share the image separately.');
      }else{
        onNotice('Your current event link is '+shareUrl+'. Download the flyer to share the image separately.');
      }
    }catch(error){
      if(error instanceof DOMException&&error.name==='AbortError')return;
      onNotice('Sharing was not available. Please try again or download the flyer.');
    }finally{setFlyerPreparing(false);}
  };
  return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><div className="register-modal"><div className="register-head"><div><span className="section-kicker">RECODE / 1.0 — REGISTRATION</span><h2>{done?'You’re on the list.':'Make your move.'}</h2><p>{done?'Your place is confirmed. Your participant account is ready.':'Tell us a little about yourself. You can register now and choose your skill interests whenever you’re ready.'}</p></div><button className="modal-close" onClick={onClose}><X/></button></div>
    {done?<div className="success-panel registration-success-panel"><div className="success-icon"><Check size={28}/></div><span className="section-kicker">YOU’RE ON THE RECODE LIST</span><h3>Welcome to RECODE.</h3><p>Your place is confirmed. Keep your registration code <strong>{registrationCode}</strong>. Sign in to My Registration on event day and scan that day's RECODE attendance QR to record your attendance. Repeat this on all three event days.</p><div className="registration-success-flyer"><div className="flyer-preview-host"><img src="/cot-family-logo.png" alt="Life of Faith Campus Fellowship logo"/><span>LIFE OF FAITH<small>CAMPUS FELLOWSHIP · UNIZIK</small></span></div><div className="flyer-preview-brand">RECODE <small>1.0</small></div><b>COUNT ME <em>IN.</em></b><strong>{form.full_name}</strong><small>11—13 DECEMBER 2026 · THREE DAYS · ALL FREE</small></div><div className="registration-success-actions"><button className="button button-dark" disabled={!flyerBlob||flyerPreparing} onClick={()=>void shareFlyer()}>{flyerPreparing?<LoaderCircle className="spin"/>:<Share2 size={16}/>} Share my flyer</button><button className="export-btn" disabled={!flyerBlob||flyerPreparing} onClick={downloadFlyer}><Download size={15}/> Download</button></div><a className="button button-light full" href="/my-registration">Go to My Registration <ArrowRight size={16}/></a><button className="under-link" onClick={onClose}>Back to the experience</button></div>:
    <form onSubmit={submit} className="registration-form"><div className="form-row"><label>Full name *<input required value={form.full_name} onChange={e=>update('full_name',e.target.value)} placeholder="Your full name"/></label><label>Email address *<input required type="email" value={form.email} onChange={e=>update('email',e.target.value)} placeholder="you@example.com"/></label><label>Create password *<input required type="password" minLength={8} autoComplete="new-password" value={form.password} onChange={e=>update('password',e.target.value)} placeholder="At least 8 characters"/></label></div><div className="form-row"><label>Phone number *<input required type="tel" value={form.phone} onChange={e=>update('phone',e.target.value)} placeholder="+234 800 000 0000"/></label><label>Department / field *<input required value={form.department} onChange={e=>update('department',e.target.value)} placeholder="e.g. Computer Science"/></label></div><label>Institution *<input required maxLength={160} value={form.institution} onChange={e=>update('institution',e.target.value)} placeholder="School, organisation or community"/></label><div className="form-row"><label>Experience level *<select value={form.skill_level} onChange={e=>update('skill_level',e.target.value)}><option>Beginner</option><option>Some experience</option><option>Intermediate</option><option>Advanced</option></select></label><label>Preferred skill area <span className="optional">OPTIONAL</span><select value={form.primary_skill_id} onChange={e=>update('primary_skill_id',e.target.value)}><option value="">I’m still exploring</option>{skills.map(s=><option value={s.id} key={s.id}>{s.name}</option>)}</select></label></div><div className="skill-picker"><span className="field-title">Other skill interests <span className="optional">OPTIONAL · SELECT ALL THAT APPLY</span></span><div className="skill-chips">{skills.filter(s=>s.id!==form.primary_skill_id).map(s=><button type="button" className={otherSkills.includes(s.id)?'skill-chip selected':'skill-chip'} onClick={()=>toggle(s.id)} key={s.id}>{otherSkills.includes(s.id)&&<Check size={12}/>} {s.name}</button>)}</div></div><label>What do you hope to gain from Recode? *<textarea required rows={3} value={form.expectations} onChange={e=>update('expectations',e.target.value)} placeholder="Tell us what you’re excited to learn, create or discover..."/></label><div className="photo-upload-wrap"><label className="photo-upload"><Camera size={19}/><span><strong>Add a profile photo</strong><small>Required · JPG, PNG or WebP · up to 5MB</small></span><input type="file" accept="image/png,image/jpeg,image/webp" required onChange={e=>setPhoto(e.target.files?.[0]??null)}/><span className="upload-action">{photo?'Change photo':'Choose photo'}</span></label>{photoPreview&&<div className="photo-upload-preview"><img src={photoPreview} alt="Your profile photo preview"/><span>Your full photo will feature on your personalised RECODE flyer.</span><button type="button" onClick={()=>setPhoto(null)}>Remove photo</button></div>}</div><button className="button button-dark full" disabled={busy}>{busy?<><LoaderCircle className="spin"/> Creating your account and confirming your place</>:'Create account & register'} {!busy&&<ArrowUpRight size={17}/>}</button><p className="form-privacy">Your information is used only to coordinate Recode 1.0 and your participation.</p></form>}
  </div></div>;
}

export default App;
