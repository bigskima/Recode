import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { BrowserQRCodeReader } from '@zxing/browser';
import { QRCodeSVG } from 'qrcode.react';
import { supabase } from '../lib/supabase';
import { ArrowLeft, Copy, Eye, CalendarDays, Mic2, Users, CheckCircle2, Clock3, Search, Download, QrCode, Layers3, BarChart3, LogOut, RefreshCw, Check, X, LoaderCircle, ScanLine, Gauge, UserPlus, ShieldCheck } from 'lucide-react';

type Participant = { id:string; full_name:string; email:string; phone:string; department:string; institution:string|null; skill_level:string; primary_skill_id:string|null; registration_code:string; qr_token:string; registration_status:string; created_at:string; expectations:string; photo_path:string|null };
type Skill = { id:string; name:string };
type ProgrammeItem={id:string;title:string;description:string|null;starts_at:string|null;ends_at:string|null;location:string|null;published:boolean};
type Speaker={id:string;full_name:string;title:string|null;bio:string|null;published:boolean};
type LearningGroup={id:string;name:string;description:string|null;capacity:number|null;skill_id:string|null};
type AttendanceRow={participant_id:string;checked_in_at:string;checkin_method:string};
type InterestRow={participant_id:string;skill_id:string};
type AdminRecord={user_id:string;email:string;role:string;created_at:string};
type Tab = 'overview'|'registrations'|'interests'|'groups'|'attendance'|'programme'|'organisers';
export default function AdminWorkspace({onClose,onNotice}:{onClose:()=>void;onNotice:(s:string)=>void}) {
 const [tab,setTab]=useState<Tab>('overview');
 const [participants,setParticipants]=useState<Participant[]>([]);
 const [skills,setSkills]=useState<Skill[]>([]);
 const [eventId,setEventId]=useState('');const [eventVenue,setEventVenue]=useState('');const [registrationOpen,setRegistrationOpen]=useState(true);const [flyerTheme,setFlyerTheme]=useState('dark-editorial');
 const [programme,setProgramme]=useState<ProgrammeItem[]>([]);const [speakers,setSpeakers]=useState<Speaker[]>([]);const [learningGroups,setLearningGroups]=useState<LearningGroup[]>([]);
 const [programTitle,setProgramTitle]=useState('');const [programDescription,setProgramDescription]=useState('');const [programTime,setProgramTime]=useState('');const [programEndTime,setProgramEndTime]=useState('');const [programLocation,setProgramLocation]=useState('');
 const [speakerName,setSpeakerName]=useState('');const [speakerTitle,setSpeakerTitle]=useState('');const [speakerBio,setSpeakerBio]=useState('');
 const [role,setRole]=useState('');
 const [adminUsers,setAdminUsers]=useState<AdminRecord[]>([]);const [newAdminEmail,setNewAdminEmail]=useState('');const [adminGrantBusy,setAdminGrantBusy]=useState(false);
 const [statusFilter,setStatusFilter]=useState('all');
 const [loading,setLoading]=useState(true);
 const [search,setSearch]=useState('');
 const [busyId,setBusyId]=useState('');
 const [scanToken,setScanToken]=useState('');
 const [scanBusy,setScanBusy]=useState(false);
 const [scanResult,setScanResult]=useState('');
 const [scannerOpen,setScannerOpen]=useState(false);
 const videoRef=useRef<HTMLVideoElement|null>(null);
 const [qrParticipant,setQrParticipant]=useState<Participant|null>(null);
 const [selectedParticipant,setSelectedParticipant]=useState<Participant|null>(null);
 const [groupsBusy,setGroupsBusy]=useState(false);
 const [attendanceRows,setAttendanceRows]=useState<AttendanceRow[]>([]);
 const [interestRows,setInterestRows]=useState<InterestRow[]>([]);
 const [signedEmail,setSignedEmail]=useState('');
 const load=useCallback(async()=>{
  if(!supabase)return;
  setLoading(true);
  const {data:{user}}=await supabase.auth.getUser();
  if(!user){setLoading(false);onNotice('Your session has expired. Please sign in again.');onClose();return;}
  setSignedEmail(user.email??'');
  const {data:admin}=await supabase.from('recode_admins').select('role').eq('user_id',user.id).maybeSingle();
  if(!admin){setLoading(false);onNotice('This account does not have organiser access.');return;}
  setRole(admin.role);
  const [people,track,event,items,peopleSpeaking,attendanceResult,interestResult,adminsResult]=await Promise.all([
   supabase.from('recode_participants').select('id,full_name,email,phone,department,institution,skill_level,primary_skill_id,registration_code,qr_token,registration_status,created_at,expectations,photo_path').order('created_at',{ascending:false}),
   supabase.from('recode_skill_options').select('id,name').eq('active',true).order('sort_order'),
   supabase.from('recode_events').select('id,venue,registration_open,flyer_theme').eq('slug','recode-1-0').single(),
   supabase.from('recode_programme_items').select('id,title,description,starts_at,ends_at,location,published').order('sort_order'),
   supabase.from('recode_speakers').select('id,full_name,title,bio,published').order('sort_order'),
   supabase.from('recode_attendance').select('participant_id,checked_in_at,checkin_method').order('checked_in_at',{ascending:false}),
   supabase.from('recode_participant_interests').select('participant_id,skill_id'),
   supabase.from('recode_admins').select('user_id,email,role,created_at').order('created_at',{ascending:true})
  ]);
  if(people.error)onNotice(people.error.message);else setParticipants((people.data??[]) as Participant[]);
  if(track.data)setSkills(track.data as Skill[]);
  if(event.data){setEventId(event.data.id);setEventVenue(event.data.venue??'');setRegistrationOpen(event.data.registration_open);setFlyerTheme(event.data.flyer_theme??'dark-editorial');const {data:groupData}=await supabase.from('recode_learning_groups').select('id,name,description,capacity,skill_id').eq('event_id',event.data.id).order('name');if(groupData)setLearningGroups(groupData as LearningGroup[]);}
  if(items.data)setProgramme(items.data as ProgrammeItem[]);
  if(peopleSpeaking.data)setSpeakers(peopleSpeaking.data as Speaker[]);
  if(attendanceResult.data)setAttendanceRows(attendanceResult.data as AttendanceRow[]);
  if(interestResult.data)setInterestRows(interestResult.data as InterestRow[]);
  if(adminsResult.data)setAdminUsers(adminsResult.data as AdminRecord[]);
  setLoading(false);
 },[onClose,onNotice]);
 useEffect(()=>{void load()},[load]);
 const skillName=(id:string|null)=>skills.find(s=>s.id===id)?.name??'Not selected';
 const filtered=useMemo(()=>participants.filter(p=>(statusFilter==='all'||p.registration_status===statusFilter)&&[p.full_name,p.email,p.phone,p.registration_code].join(' ').toLowerCase().includes(search.toLowerCase())),[participants,search,statusFilter]);
 const confirmed=participants.filter(p=>p.registration_status==='confirmed').length;
 const pending=participants.filter(p=>p.registration_status==='pending').length;
 const cancelled=participants.filter(p=>p.registration_status==='cancelled').length;
 const checkedIn=attendanceRows.length;
 const notArrived=Math.max(confirmed-checkedIn,0);
 const attendanceRate=confirmed?Math.round((checkedIn/confirmed)*100):0;
 const grantAdmin=async(e:FormEvent)=>{e.preventDefault();if(!supabase||role!=='owner'||!newAdminEmail.trim())return;setAdminGrantBusy(true);const {data,error}=await supabase.rpc('grant_recode_admin_by_email',{p_email:newAdminEmail.trim()});setAdminGrantBusy(false);if(error){onNotice(error.message);return;}if(!data?.success){onNotice(data?.message??'Could not grant organiser access.');return;}setNewAdminEmail('');onNotice(data.already_admin?'This account already has organiser access.':'Organiser access granted to '+data.email+'.');await load();};
 const approve=async(p:Participant)=>{
  if(!supabase)return;setBusyId(p.id);
  const {error}=await supabase.from('recode_participants').update({registration_status:'confirmed'}).eq('id',p.id);
  setBusyId('');
  if(error)onNotice(error.message);else{onNotice('Registration confirmed. The participant QR pass is now available.');await load();}
 };
 const cancel=async(p:Participant)=>{
  if(!supabase||!window.confirm('Cancel this participant registration?'))return;
  setBusyId(p.id);const {error}=await supabase.from('recode_participants').update({registration_status:'cancelled'}).eq('id',p.id);setBusyId('');
  if(error)onNotice(error.message);else await load();
 };
 const checkIn=async(tokenValue=scanToken)=>{
  if(!supabase||!tokenValue.trim())return;setScanBusy(true);setScanResult('');
  const rawToken=tokenValue.trim();const qrToken=rawToken.startsWith('http')?new URL(rawToken).pathname.split('/').filter(Boolean).pop()??rawToken:rawToken;
  const {data:p,error}=await supabase.from('recode_participants').select('id,event_id,full_name,registration_status').eq('qr_token',qrToken).maybeSingle();
  if(error||!p){setScanResult('No matching participant pass was found.');setScanBusy(false);return;}
  if(p.registration_status!=='confirmed'){setScanResult('This registration is not confirmed yet.');setScanBusy(false);return;}
  const {error:insertError}=await supabase.from('recode_attendance').insert({event_id:p.event_id,participant_id:p.id,checkin_method:'qr'});
  if(insertError){setScanResult(insertError.code==='23505'?'This participant has already checked in.':insertError.message);setScanBusy(false);return;}
  setScanResult(p.full_name+' checked in successfully.');setScanToken('');setScanBusy(false);await load();
 };
 useEffect(()=>{
  if(!scannerOpen||!videoRef.current)return;
  const reader=new BrowserQRCodeReader();let active=true;let stopCamera:(()=>void)|undefined;
  reader.decodeFromVideoDevice(undefined,videoRef.current,(result,_error,controls)=>{
   stopCamera=()=>controls.stop();
   if(result&&active){const value=result.getText();active=false;controls.stop();setScannerOpen(false);setScanToken(value);void checkIn(value);}
  }).then(controls=>{if(!active)controls.stop();else stopCamera=()=>controls.stop();}).catch(()=>{if(active){setScannerOpen(false);setScanResult('Camera access was unavailable. Paste the QR token instead.');}});
  return()=>{active=false;stopCamera?.();};
 },[scannerOpen]);
 const buildGroups=async()=>{
  if(!supabase||!eventId)return;
  if(!window.confirm('Rebuild learning groups? Existing automatic group assignments will be replaced.'))return;
  setGroupsBusy(true);
  const eligible=participants.filter(p=>p.registration_status==='confirmed'&&p.primary_skill_id);
  if(!eligible.length){onNotice('Confirm registrations before creating learning groups.');setGroupsBusy(false);return;}
  const eligibleById=new Map(eligible.map(person=>[person.id,person]));
  const allInterests=interestRows.filter(row=>eligibleById.has(row.participant_id));
  const rows=allInterests.length?allInterests:eligible.map(person=>({participant_id:person.id,skill_id:person.primary_skill_id!}));
  const skillCounts=new Map<string,number>();
  rows.forEach(row=>skillCounts.set(row.skill_id,(skillCounts.get(row.skill_id)??0)+1));
  const grouped=new Map<string,{skillId:string;level:string;members:Participant[]}>();
  rows.forEach(row=>{
   const person=eligibleById.get(row.participant_id);if(!person)return;
   const level=person.skill_level;const key=row.skill_id+'::'+level;
   const entry=grouped.get(key)??{skillId:row.skill_id,level,members:[]};
   entry.members.push(person);grouped.set(key,entry);
  });
  const eventGroupIds=learningGroups.map(group=>group.id);
  if(eventGroupIds.length){
   const {error:clearMembersError}=await supabase.from('recode_group_members').delete().in('group_id',eventGroupIds);
   if(clearMembersError){onNotice(clearMembersError.message);setGroupsBusy(false);return;}
   const {error:clearGroupsError}=await supabase.from('recode_learning_groups').delete().eq('event_id',eventId);
   if(clearGroupsError){onNotice(clearGroupsError.message);setGroupsBusy(false);return;}
  }
  const popularThreshold=Math.max(3,Math.ceil(eligible.length*0.15));
  let assigned=0;
  for(const entry of grouped.values()){
   const name=skillName(entry.skillId);
   const popular=(skillCounts.get(entry.skillId)??0)>=popularThreshold;
   const {data:group,error}=await supabase.from('recode_learning_groups').insert({
    event_id:eventId,name:name+' · '+entry.level,skill_id:entry.skillId,
    description:popular?'Shared learning session for a popular interest, balanced by experience level.':'Focused small-group breakout for a specialist interest.',
    capacity:entry.members.length
   }).select('id').single();
   if(error||!group)continue;
   const {error:memberError}=await supabase.from('recode_group_members').insert(entry.members.map(person=>({group_id:group.id,participant_id:person.id})));
   if(!memberError)assigned+=entry.members.length;
  }
  setGroupsBusy(false);await load();onNotice('Experience-balanced learning groups created across '+grouped.size+' skill and level combinations, with '+assigned+' group assignments.');setTab('groups');
 };
 const saveEvent=async()=>{if(!supabase||!eventId)return;const {error}=await supabase.from('recode_events').update({venue:eventVenue,registration_open:registrationOpen,flyer_theme:flyerTheme}).eq('id',eventId);if(error)onNotice(error.message);else onNotice('Event settings saved.');};
 const addProgramme=async(e:FormEvent)=>{e.preventDefault();if(!supabase||!eventId||!programTitle.trim())return;const {error}=await supabase.from('recode_programme_items').insert({event_id:eventId,title:programTitle.trim(),description:programDescription.trim()||null,starts_at:programTime?new Date(programTime).toISOString():null,ends_at:programEndTime?new Date(programEndTime).toISOString():null,location:programLocation.trim()||null,published:true,sort_order:programme.length+1});if(error)onNotice(error.message);else{setProgramTitle('');setProgramDescription('');setProgramTime('');setProgramEndTime('');setProgramLocation('');onNotice('Programme item published.');await load();}};
 const addSpeaker=async(e:FormEvent)=>{e.preventDefault();if(!supabase||!eventId||!speakerName.trim())return;const {error}=await supabase.from('recode_speakers').insert({event_id:eventId,full_name:speakerName.trim(),title:speakerTitle.trim()||null,bio:speakerBio.trim()||null,published:true,sort_order:speakers.length+1});if(error)onNotice(error.message);else{setSpeakerName('');setSpeakerTitle('');setSpeakerBio('');onNotice('Speaker profile published.');await load();}};
 const exportAttendance=()=>{
  const rows=[['Participant','Email','Registration code','Checked in at','Method'],...attendanceRows.map(row=>{const p=participants.find(person=>person.id===row.participant_id);return[p?.full_name??'Unknown',p?.email??'',p?.registration_code??'',row.checked_in_at,row.checkin_method];})];
  const csv=rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));const a=document.createElement('a');a.href=url;a.download='recode-1.0-attendance.csv';a.click();URL.revokeObjectURL(url);
 };
 const exportCsv=()=>{
  const rows=[['Name','Email','Phone','Department','Institution','Level','Primary track','Status','Registration code'],...filtered.map(p=>[p.full_name,p.email,p.phone,p.department,p.institution??'',p.skill_level,skillName(p.primary_skill_id),p.registration_status,p.registration_code])];
  const csv=rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));const a=document.createElement('a');a.href=url;a.download='recode-1.0-registrations.csv';a.click();URL.revokeObjectURL(url);
 };
 const signOut=async()=>{await supabase?.auth.signOut();onClose();};
 const activeParticipantIds=new Set(participants.filter(p=>p.registration_status!=='cancelled').map(p=>p.id));
 const counts=skills.map(s=>({name:s.name,count:interestRows.filter(row=>row.skill_id===s.id&&activeParticipantIds.has(row.participant_id)).length})).filter(s=>s.count).sort((a,b)=>b.count-a.count);
 if(loading)return <div className="admin-workspace"><div className="admin-loading"><LoaderCircle className="spin"/> Loading organiser workspace…</div></div>;
 return <div className="admin-workspace"><header className="admin-top"><button className="admin-back" onClick={onClose}><ArrowLeft size={17}/> Back to site</button><div className="admin-brand">RECODE <span>ADMIN</span></div><div className="admin-user">{signedEmail}<button onClick={signOut} title="Sign out"><LogOut size={16}/></button></div></header>
 <div className="admin-main"><div className="admin-welcome"><div><span className="section-kicker">RECODE 1.0 / CONTROL ROOM</span><h1>Good to have you<br/>back<span>.</span></h1><p>One view of your people, programme and event day.</p></div><button className="admin-refresh" onClick={()=>void load()}><RefreshCw size={15}/> Refresh</button></div>
 <div className="admin-stats"><div><span>REGISTERED</span><strong>{participants.length-cancelled}</strong><small>Active applications</small></div><div><span>AWAITING REVIEW</span><strong>{pending}</strong><small>Need confirmation</small></div><div><span>CONFIRMED</span><strong>{confirmed}</strong><small>Expected at the venue</small></div><div><span>CHECKED IN</span><strong>{checkedIn}</strong><small>People who arrived</small></div><div><span>NOT YET ARRIVED</span><strong>{notArrived}</strong><small>Of confirmed participants</small></div><div><span>ATTENDANCE RATE</span><strong>{attendanceRate}%</strong><small>Of confirmed participants</small></div></div>
 <nav className="admin-tabs">{([['overview','Overview',Gauge],['registrations','Attendees',Users],['interests','Skill insights',BarChart3],['groups','Learning groups',Layers3],['attendance','Check-in desk',ScanLine],['programme','Programme',CalendarDays],...(role==='owner'?[['organisers','Organisers',ShieldCheck] as const]:[])] as const).map(([id,label,Icon])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><Icon size={16}/>{label}</button>)}</nav>
 {tab==='overview'&&<section className="admin-panel"><div className="panel-head"><div><h2>Event day at a glance</h2><p>A quick picture of registrations and the people who have arrived.</p></div><button className="export-btn" onClick={()=>setTab('attendance')}><ScanLine size={15}/> Open check-in</button></div><div className="event-pulse-grid"><article><span>PEOPLE REGISTERED</span><strong>{participants.length-cancelled}</strong><small>Excluding cancelled applications</small></article><article><span>READY TO ATTEND</span><strong>{confirmed}</strong><small>Confirmed participants</small></article><article className="pulse-arrived"><span>PEOPLE WHO CAME</span><strong>{checkedIn}</strong><small>Verified check-ins</small></article><article><span>STILL EXPECTED</span><strong>{notArrived}</strong><small>Confirmed, not checked in</small></article></div><div className="overview-lower"><div><h3>Interest by learning track</h3>{counts.length?counts.map((item,i)=><div className="overview-track" key={item.name}><span>{item.name}</span><div><i style={{width:(item.count/Math.max(1,...counts.map(c=>c.count))*100)+'%'}}/></div><b>{item.count}</b></div>):<p className="empty-state">No track selections yet.</p>}</div><div><h3>Attendance progress</h3><div className="attendance-ring" style={{'--attendance':attendanceRate+'%'} as React.CSSProperties}><strong>{attendanceRate}%</strong><span>of confirmed</span></div><p className="overview-caption">{checkedIn} checked in · {notArrived} not yet arrived</p></div></div></section>}
 {tab==='registrations'&&<section className="admin-panel"><div className="panel-head"><div><h2>Participant registrations</h2><p>Review applications and issue event passes.</p></div><button className="export-btn" onClick={exportCsv}><Download size={15}/> Export CSV</button></div><div className="table-tools"><div className="admin-search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, email, phone or code"/></div><select className="status-filter" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="all">All statuses</option><option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="cancelled">Cancelled</option></select><span>{filtered.length} people</span></div><div className="participant-list">{filtered.map(p=><article className="participant-row" key={p.id}><div className="participant-avatar">{p.full_name.split(/\s+/).slice(0,2).map(n=>n[0]).join('').toUpperCase()}</div><div className="participant-info"><strong>{p.full_name}</strong><span>{p.department} · {p.institution??'UNIZIK'}</span><small>{skillName(p.primary_skill_id)} · {p.skill_level}</small></div><span className={'status-pill '+p.registration_status}>{p.registration_status}</span><div className="participant-actions">{p.registration_status==='pending'?<button className="approve-btn" disabled={busyId===p.id} onClick={()=>void approve(p)}>{busyId===p.id?<LoaderCircle className="spin"/>:<Check size={14}/>} Confirm</button>:p.registration_status==='confirmed'?<button className="pass-btn" onClick={()=>setQrParticipant(p)}><QrCode size={15}/> Pass</button>:null}<button className="pass-btn" onClick={()=>setSelectedParticipant(p)}><Eye size={14}/> Details</button>{p.registration_status!=='cancelled'&&<button className="icon-action" title="Cancel registration" onClick={()=>void cancel(p)}><X size={15}/></button>}</div></article>)}{!filtered.length&&<div className="empty-state">No registrations found yet.</div>}</div></section>}
 {tab==='organisers'&&role==='owner'&&<section className="admin-panel"><div className="panel-head"><div><h2>Organiser access</h2><p>Only the event owner can add or remove people who manage Recode.</p></div><span className="checkin-tag"><ShieldCheck size={15}/> OWNER CONTROL</span></div><form className="organiser-add-form" onSubmit={grantAdmin}><label>Person's sign-in email<input type="email" required value={newAdminEmail} onChange={e=>setNewAdminEmail(e.target.value)} placeholder="name@example.com"/></label><button className="button button-dark" disabled={adminGrantBusy}>{adminGrantBusy?<LoaderCircle className="spin"/>:<UserPlus size={16}/>} Grant organiser access</button></form><p className="group-note">The person must first create their Recode sign-in account with this email. This action grants access only; it does not create a password or send an invitation.</p><div className="organiser-list">{adminUsers.map(person=><article key={person.user_id}><div className="organiser-avatar"><ShieldCheck size={17}/></div><div><strong>{person.email}</strong><small>Added {new Date(person.created_at).toLocaleDateString('en-NG')}</small></div><span className={'status-pill '+(person.role==='owner'?'confirmed':'pending')}>{person.role}</span></article>)}</div></section>}
 {tab==='interests'&&<section className="admin-panel"><div className="panel-head"><div><h2>Skill interest overview</h2><p>See where participant curiosity is gathering.</p></div></div><div className="interest-list">{counts.map((s,i)=><div className="interest-row" key={s.name}><span>{String(i+1).padStart(2,'0')}</span><strong>{s.name}</strong><div className="interest-track"><i style={{width:(s.count/Math.max(1,confirmed,pending))*100+'%'}}/></div><b>{s.count}</b></div>)}</div></section>}
 {tab==='groups'&&<section className="admin-panel"><div className="panel-head"><div><h2>Learning groups</h2><p>Automatically group confirmed participants by their primary learning track.</p></div><button className="export-btn" onClick={()=>void buildGroups()} disabled={groupsBusy}>{groupsBusy?<LoaderCircle className="spin"/>:<Layers3 size={15}/>} Build groups</button></div><p className="group-note">Participants are split by primary skill and experience level. Popular tracks become shared sessions; smaller interests become focused breakouts.</p><div className="learning-group-list">{learningGroups.map(g=><article key={g.id}><div><strong>{g.name}</strong><p>{g.description}</p></div><span>{g.capacity??0} participants</span></article>)}{!learningGroups.length&&<div className="empty-state">No learning groups created yet.</div>}</div></section>}
 {tab==='programme'&&<section className="admin-panel"><div className="panel-head"><div><h2>Programme & event details</h2><p>Keep the public page current as the event comes together.</p></div></div><div className="programme-admin-settings"><label>Venue<input value={eventVenue} onChange={e=>setEventVenue(e.target.value)} placeholder="Venue name or announcement"/></label><label className="registration-toggle"><input type="checkbox" checked={registrationOpen} onChange={e=>setRegistrationOpen(e.target.checked)}/> Registration is open</label><label>Flyer template<select value={flyerTheme} onChange={e=>setFlyerTheme(e.target.value)}><option value="dark-editorial">Dark editorial</option><option value="warm-paper">Warm paper</option><option value="bold-contrast">Bold contrast</option></select></label><button className="export-btn" onClick={()=>void saveEvent()}>Save event settings</button></div><div className="programme-admin-grid"><form className="programme-admin-form" onSubmit={addProgramme}><h3><CalendarDays size={17}/> Add programme item</h3><label>Session title<input required value={programTitle} onChange={e=>setProgramTitle(e.target.value)} placeholder="e.g. Opening session"/></label><label>Start time<input type="datetime-local" value={programTime} onChange={e=>setProgramTime(e.target.value)}/></label><label>End time<input type="datetime-local" value={programEndTime} onChange={e=>setProgramEndTime(e.target.value)}/></label><label>Session location<input value={programLocation} onChange={e=>setProgramLocation(e.target.value)} placeholder="Room or venue area"/></label><label>Short description<textarea rows={3} value={programDescription} onChange={e=>setProgramDescription(e.target.value)} placeholder="What participants can expect"/></label><button className="button button-dark">Publish session</button></form><form className="programme-admin-form" onSubmit={addSpeaker}><h3><Mic2 size={17}/> Add speaker / facilitator</h3><label>Full name<input required value={speakerName} onChange={e=>setSpeakerName(e.target.value)} placeholder="Speaker name"/></label><label>Role / expertise<input value={speakerTitle} onChange={e=>setSpeakerTitle(e.target.value)} placeholder="e.g. Product Designer"/></label><label>Short bio<textarea rows={3} value={speakerBio} onChange={e=>setSpeakerBio(e.target.value)} placeholder="A short introduction"/></label><button className="button button-dark">Publish profile</button></form></div><div className="content-admin-list"><h3>Published programme ({programme.length})</h3>{programme.map(item=><div key={item.id}><strong>{item.title}</strong><span>{item.starts_at?new Date(item.starts_at).toLocaleString():'Time TBA'}{item.location?' · '+item.location:''}</span></div>)}<h3>Published speakers ({speakers.length})</h3>{speakers.map(person=><div key={person.id}><strong>{person.full_name}</strong><span>{person.title}</span></div>)}</div></section>}
 {tab==='attendance'&&<section className="admin-panel"><div className="panel-head"><div><h2>Event check-in</h2><p>Scan a participant's personal QR pass or paste its token below.</p></div><span className="checkin-tag"><QrCode size={15}/> QR VALIDATION</span></div><div className="checkin-box"><ScanLine size={30}/>{scannerOpen&&<video ref={videoRef} className="qr-video" muted playsInline/>}<button className="export-btn" onClick={()=>setScannerOpen(!scannerOpen)}><ScanLine size={15}/>{scannerOpen?'Stop camera':'Open camera scanner'}</button><label>Participant QR token<input value={scanToken} onChange={e=>setScanToken(e.target.value)} placeholder="Paste or scan the unique pass token"/></label><button className="button button-dark" onClick={()=>void checkIn()} disabled={scanBusy||!scanToken.trim()}>{scanBusy?<LoaderCircle className="spin"/>:'Validate & check in'} <CheckCircle2 size={16}/></button>{scanResult&&<div className={scanResult.includes('successfully')?'scan-result good':'scan-result'}>{scanResult}</div>}</div><div className="attendance-records"><div className="panel-head"><div><h3>Attendance register</h3><p>{attendanceRows.length} confirmed check-ins</p></div><button className="export-btn" onClick={exportAttendance}><Download size={14}/> Export attendance</button></div>{attendanceRows.slice(0,30).map(row=>{const person=participants.find(p=>p.id===row.participant_id);return <div className="attendance-record" key={row.participant_id}><div><strong>{person?.full_name??'Participant'}</strong><small>{person?.registration_code??''}</small></div><time>{new Date(row.checked_in_at).toLocaleString()}</time></div>})}{!attendanceRows.length&&<div className="empty-state">No one has checked in yet.</div>}</div><p className="group-note">A successful check-in is recorded once. Repeated scans are rejected by the database.</p></section>}
 </div>
 {selectedParticipant&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setSelectedParticipant(null)}}><div className="participant-detail-modal"><button className="modal-close" onClick={()=>setSelectedParticipant(null)}><X/></button><span className="section-kicker">APPLICATION / {selectedParticipant.registration_code}</span><h2>{selectedParticipant.full_name}</h2><span className={'status-pill '+selectedParticipant.registration_status}>{selectedParticipant.registration_status}</span>{selectedParticipant.photo_path&&supabase&&<img className="participant-detail-photo" src={supabase.storage.from('recode-profile-photos').getPublicUrl(selectedParticipant.photo_path).data.publicUrl} alt={selectedParticipant.full_name}/>}<div className="participant-detail-grid"><div><small>EMAIL</small><strong>{selectedParticipant.email}</strong></div><div><small>PHONE</small><strong>{selectedParticipant.phone}</strong></div><div><small>DEPARTMENT / FIELD</small><strong>{selectedParticipant.department}</strong></div><div><small>INSTITUTION</small><strong>{selectedParticipant.institution||'Not provided'}</strong></div><div><small>PRIMARY TRACK</small><strong>{skillName(selectedParticipant.primary_skill_id)}</strong></div><div><small>EXPERIENCE</small><strong>{selectedParticipant.skill_level}</strong></div></div><div className="participant-expectations"><small>WHAT THEY HOPE TO GAIN</small><p>{selectedParticipant.expectations}</p></div><div className="pass-actions">{selectedParticipant.registration_status==='pending'&&<button className="button button-dark" onClick={()=>{void approve(selectedParticipant);setSelectedParticipant(null)}}><Check size={15}/> Confirm registration</button>}{selectedParticipant.registration_status==='confirmed'&&<button className="export-btn" onClick={()=>{setQrParticipant(selectedParticipant);setSelectedParticipant(null)}}><QrCode size={15}/> View event pass</button>}</div></div></div>}
 {qrParticipant&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setQrParticipant(null)}}><div className="pass-modal"><button className="modal-close" onClick={()=>setQrParticipant(null)}><X/></button><span className="section-kicker">RECODE 1.0 / PERSONAL EVENT PASS</span><h2>{qrParticipant.full_name}</h2><p>{qrParticipant.registration_code}</p><div className="pass-qr"><QRCodeSVG value={window.location.origin+'/pass/'+qrParticipant.qr_token} size={210} level="H" includeMargin/></div><strong>CONFIRMED PARTICIPANT</strong><small>Present this code to the organiser at the venue for check-in.</small><div className="pass-actions"><button className="export-btn" onClick={()=>{const svg=document.querySelector('.pass-qr svg');if(!svg)return;const data=new XMLSerializer().serializeToString(svg);const blob=new Blob([data],{type:'image/svg+xml'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=qrParticipant.registration_code+'-qr.svg';a.click();URL.revokeObjectURL(url)}}><Download size={15}/> Download QR</button><button className="export-btn" onClick={()=>void navigator.clipboard.writeText(window.location.origin+'/pass/'+qrParticipant.qr_token)}><Copy size={15}/> Copy pass link</button></div></div></div>}
 </div>;
}
