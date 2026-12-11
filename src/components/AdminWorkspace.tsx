import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { supabase } from '../lib/supabase';
import { ArrowLeft, ArrowRight, Copy, Eye, CalendarDays, Mic2, Users, CheckCircle2, Clock3, Search, Download, QrCode, Layers3, BarChart3, Sparkles, LogOut, RefreshCw, Check, X, LoaderCircle, ImagePlus, Upload, Trash2, ChevronUp, ChevronDown, Handshake, ExternalLink, Share2 } from 'lucide-react';

type Participant = { id:string; full_name:string; email:string; phone:string; department:string; institution:string|null; skill_level:string; primary_skill_id:string|null; registration_code:string; registration_status:string; created_at:string; expectations:string; photo_path:string|null; is_walk_in:boolean };
type Skill = { id:string; name:string };
type ProgrammeItem={id:string;title:string;description:string|null;starts_at:string|null;ends_at:string|null;location:string|null;published:boolean};
type Speaker={id:string;full_name:string;title:string|null;bio:string|null;photo_path:string|null;published:boolean};
type EventMedia={id:string;title:string;alt_text:string;description:string|null;image_path:string;sort_order:number;published:boolean};
type Partner={id:string;name:string;partner_type:string;tagline:string|null;description:string|null;logo_path:string|null;website_url:string|null;learning_url:string|null;referral_label:string|null;sponsor_tier:string;show_on_site:boolean;show_on_flyer:boolean;published:boolean;sort_order:number};
type SocialLinks={tiktok:string;facebook:string;youtube:string;twitter:string;instagram:string};
type LearningGroup={id:string;name:string;description:string|null;capacity:number|null;skill_id:string|null};
type AttendanceRow={participant_id:string;event_day_id:string;checked_in_at:string;checkin_method:string};
type EventDay={id:string;day_number:number;label:string;event_date:string;qr_token:string};
type InterestRow={participant_id:string;skill_id:string};
type Tab = 'overview'|'registrations'|'interests'|'groups'|'registrationqr'|'attendance'|'programme'|'media'|'partners'|'social';
export default function AdminWorkspace({onClose,onNotice}:{onClose:()=>void;onNotice:(s:string)=>void}) {
 const [tab,setTab]=useState<Tab>('overview');
 const [participants,setParticipants]=useState<Participant[]>([]);
 const [skills,setSkills]=useState<Skill[]>([]);
 const [eventId,setEventId]=useState('');const [eventVenue,setEventVenue]=useState('');const [registrationOpen,setRegistrationOpen]=useState(true);const [flyerTheme,setFlyerTheme]=useState('dark-editorial');const [socialLinks,setSocialLinks]=useState<SocialLinks>({tiktok:'',facebook:'',youtube:'',twitter:'',instagram:''});
 const [programme,setProgramme]=useState<ProgrammeItem[]>([]);const [speakers,setSpeakers]=useState<Speaker[]>([]);const [learningGroups,setLearningGroups]=useState<LearningGroup[]>([]);const [eventMedia,setEventMedia]=useState<EventMedia[]>([]);const [partners,setPartners]=useState<Partner[]>([]);
 const [programTitle,setProgramTitle]=useState('');const [programDescription,setProgramDescription]=useState('');const [programTime,setProgramTime]=useState('');const [programEndTime,setProgramEndTime]=useState('');const [programLocation,setProgramLocation]=useState('');
 const [speakerName,setSpeakerName]=useState('');const [speakerTitle,setSpeakerTitle]=useState('');const [speakerBio,setSpeakerBio]=useState('');const [speakerPhotoFile,setSpeakerPhotoFile]=useState<File|null>(null);
 const [galleryTitle,setGalleryTitle]=useState('');const [galleryAltText,setGalleryAltText]=useState('');const [galleryDescription,setGalleryDescription]=useState('');const [galleryFile,setGalleryFile]=useState<File|null>(null);const [galleryBusy,setGalleryBusy]=useState(false);const [photoBusyId,setPhotoBusyId]=useState('');
 const [eventArtworkPath,setEventArtworkPath]=useState('');const [eventArtworkFile,setEventArtworkFile]=useState<File|null>(null);const [mainFlyerPath,setMainFlyerPath]=useState('');const [programFlyerPath,setProgramFlyerPath]=useState('');const [partnershipFlyerPath,setPartnershipFlyerPath]=useState('');const [mainFlyerFile,setMainFlyerFile]=useState<File|null>(null);const [programFlyerFile,setProgramFlyerFile]=useState<File|null>(null);const [partnershipFlyerFile,setPartnershipFlyerFile]=useState<File|null>(null);const [flyerUploadBusy,setFlyerUploadBusy]=useState<'artwork'|'main'|'programme'|'partnership'|null>(null);
 const [partnerName,setPartnerName]=useState('');const [partnerType,setPartnerType]=useState('brand');const [partnerTagline,setPartnerTagline]=useState('');const [partnerDescription,setPartnerDescription]=useState('');const [partnerWebsite,setPartnerWebsite]=useState('');const [partnerLearningUrl,setPartnerLearningUrl]=useState('');const [partnerReferralLabel,setPartnerReferralLabel]=useState('Explore learning opportunities');const [partnerTier,setPartnerTier]=useState('community');const [partnerLogo,setPartnerLogo]=useState<File|null>(null);const [partnerBusy,setPartnerBusy]=useState(false);
 const [role,setRole]=useState('');
 const [loading,setLoading]=useState(true);
 const [search,setSearch]=useState('');
 const [registrationFilter,setRegistrationFilter]=useState('all');
 const [attendanceSearch,setAttendanceSearch]=useState('');
 const [walkinForm,setWalkinForm]=useState({full_name:'',email:'',phone:'',department:'',institution:'',skill_level:'Beginner',primary_skill_id:''});
 const [walkinBusy,setWalkinBusy]=useState(false);
 const [busyId,setBusyId]=useState('');
 const [selectedParticipant,setSelectedParticipant]=useState<Participant|null>(null);
 const [groupsBusy,setGroupsBusy]=useState(false);
 const [attendanceRows,setAttendanceRows]=useState<AttendanceRow[]>([]);
 const [eventDays,setEventDays]=useState<EventDay[]>([]);
 const [selectedDayId,setSelectedDayId]=useState('');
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
  const [people,track,event,items,peopleSpeaking,attendanceResult,interestResult]=await Promise.all([
   supabase.from('recode_participants').select('id,full_name,email,phone,department,institution,skill_level,primary_skill_id,registration_code,registration_status,created_at,expectations,photo_path,is_walk_in').order('created_at',{ascending:false}),
   supabase.from('recode_skill_options').select('id,name').eq('active',true).order('sort_order'),
   supabase.from('recode_events').select('id,venue,registration_open,flyer_theme,social_links,event_artwork_path,main_flyer_path,program_flyer_path,partnership_flyer_path').eq('slug','recode-1-0').single(),
   supabase.from('recode_programme_items').select('id,title,description,starts_at,ends_at,location,published').order('sort_order'),
   supabase.from('recode_speakers').select('id,full_name,title,bio,photo_path,published').order('sort_order'),
   supabase.from('recode_attendance').select('participant_id,event_day_id,checked_in_at,checkin_method').order('checked_in_at',{ascending:false}),
   supabase.from('recode_participant_interests').select('participant_id,skill_id'),
  ]);
  if(people.error)onNotice('Participant details could not be loaded. Refresh the dashboard and try again.');else setParticipants((people.data??[]) as Participant[]);
  if(track.data)setSkills(track.data as Skill[]);
  if(event.data){setEventId(event.data.id);setEventVenue(event.data.venue??'');setRegistrationOpen(event.data.registration_open);setFlyerTheme('dark-editorial');setEventArtworkPath(event.data.event_artwork_path??'');setMainFlyerPath(event.data.main_flyer_path??'');setProgramFlyerPath(event.data.program_flyer_path??'');setPartnershipFlyerPath(event.data.partnership_flyer_path??'');const savedSocial=(event.data.social_links??{}) as Partial<SocialLinks>;setSocialLinks({tiktok:savedSocial.tiktok??'',facebook:savedSocial.facebook??'',youtube:savedSocial.youtube??'',twitter:savedSocial.twitter??'',instagram:savedSocial.instagram??''});const {data:dayData,error:dayError}=await supabase.from('recode_event_days').select('id,day_number,label,event_date,qr_token').eq('event_id',event.data.id).order('day_number');if(dayError)onNotice('Event-day details could not be loaded. Refresh the dashboard and try again.');else if(dayData){setEventDays(dayData as EventDay[]);setSelectedDayId(current=>current&&dayData.some(day=>day.id===current)?current:(dayData[0]?.id??''));}const {data:groupData}=await supabase.from('recode_learning_groups').select('id,name,description,capacity,skill_id').eq('event_id',event.data.id).order('name');if(groupData)setLearningGroups(groupData as LearningGroup[]);const {data:mediaData}=await supabase.from('recode_event_media').select('id,title,alt_text,description,image_path,sort_order,published').eq('event_id',event.data.id).order('sort_order');if(mediaData)setEventMedia(mediaData as EventMedia[]);}
  if(items.data)setProgramme(items.data as ProgrammeItem[]);
  if(peopleSpeaking.data)setSpeakers(peopleSpeaking.data as Speaker[]);
  if(attendanceResult.data)setAttendanceRows(attendanceResult.data as AttendanceRow[]);
  if(interestResult.data)setInterestRows(interestResult.data as InterestRow[]);
  if(event.data){const {data:partnerData,error:partnerError}=await supabase.from('recode_partners').select('id,name,partner_type,tagline,description,logo_path,website_url,learning_url,referral_label,sponsor_tier,show_on_site,show_on_flyer,published,sort_order').eq('event_id',event.data.id).order('sort_order');if(partnerError)onNotice('Partner details could not be loaded. Refresh the dashboard and try again.');else setPartners((partnerData??[]) as Partner[]);}
  setLoading(false);
 },[onClose,onNotice]);
 useEffect(()=>{void load()},[load]);
 const skillName=(id:string|null)=>skills.find(s=>s.id===id)?.name??'Not selected';
 const registrationStatusLabel=(status:string)=>{
  if(status==='pending')return 'Registered';
  if(status==='confirmed')return 'Confirmed';
  if(status==='cancelled')return 'Cancelled';
  return 'Needs attention';
 };
 const participantSkillNames=(participantId:string)=>{
  const names=interestRows.filter(row=>row.participant_id===participantId).map(row=>skillName(row.skill_id)).filter(name=>name!=='Not selected');
  return names.length?names.join(', '):'No skill preference yet';
 };
 const filtered=useMemo(()=>participants.filter(p=>[p.full_name,p.email,p.phone,p.registration_code,participantSkillNames(p.id)].join(' ').toLowerCase().includes(search.toLowerCase())&&(registrationFilter==='all'||p.registration_status===registrationFilter)),[participants,search,registrationFilter,interestRows,skills]);
 const checkInMatches=useMemo(()=>attendanceSearch.trim().length<2?[]:participants.filter(p=>[p.full_name,p.email,p.phone,p.registration_code].join(' ').toLowerCase().includes(attendanceSearch.trim().toLowerCase())).slice(0,8),[participants,attendanceSearch]);
 const confirmed=participants.filter(p=>p.registration_status!=='cancelled').length;
 const pending=0;
 const cancelled=participants.filter(p=>p.registration_status==='cancelled').length;
 const selectedDay=eventDays.find(day=>day.id===selectedDayId);
 const registrationQrUrl=`${window.location.origin}/?register=1`;
 const dayAttendanceRows=attendanceRows.filter(row=>row.event_day_id===selectedDayId);
 const checkedInIds=new Set(dayAttendanceRows.map(row=>row.participant_id));
 const noPreference=participants.filter(p=>p.registration_status!=='cancelled'&&!interestRows.some(row=>row.participant_id===p.id)&&!p.primary_skill_id).length;
 const uniqueAttendees=new Set(attendanceRows.map(row=>row.participant_id)).size;
 const attendanceRate=confirmed?Math.round((attendanceRows.length/(confirmed*3))*100):0;
 const fullyAttendedCount=participants.filter(p=>eventDays.length===3&&eventDays.every(day=>attendanceRows.some(row=>row.participant_id===p.id&&row.event_day_id===day.id))).length;
 const cancel=async(p:Participant)=>{
  if(!supabase||!window.confirm('Cancel this participant registration?'))return;
  setBusyId(p.id);const {error}=await supabase.from('recode_participants').update({registration_status:'cancelled'}).eq('id',p.id);setBusyId('');
  if(error)onNotice('That change could not be completed. Please try again.');else await load();
 };
 const markAttendance=async(participantId:string,name='This participant')=>{
  if(!supabase||!selectedDayId){onNotice('Choose an event day first.');return;}
  const {data,error}=await supabase.rpc('admin_checkin_recode_participant',{p_participant_id:participantId,p_day_id:selectedDayId,p_method:'manual'});
  if(error||!data?.success){onNotice('Attendance could not be recorded. Please check the selected day and try again.');return;}
  onNotice(data.already_checked_in?name+' is already marked present for '+(selectedDay?.label??'this day')+'.':name+' marked present for '+(selectedDay?.label??'this day')+'.');
  await load();
 };
 const downloadQrPoster=async(day:EventDay)=>{
  const source=document.getElementById('recode-day-qr-'+day.day_number)?.querySelector('svg');
  if(!source){onNotice('This day’s attendance code is not ready yet.');return;}
  const svg=source.cloneNode(true) as SVGSVGElement;
  svg.setAttribute('width','900');svg.setAttribute('height','900');svg.setAttribute('xmlns','http://www.w3.org/2000/svg');
  const svgMarkup=new XMLSerializer().serializeToString(svg);
  const image=new Image();
  image.onload=()=>{
   const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=1500;
   const ctx=canvas.getContext('2d');if(!ctx){onNotice('The attendance poster could not be prepared on this device.');return;}
   ctx.fillStyle='#fffaf3';ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.fillStyle='#191916';ctx.fillRect(0,0,canvas.width,250);
   ctx.fillStyle='#ff9a61';ctx.font='800 28px Arial';ctx.textAlign='center';ctx.fillText('LIFE OF FAITH CAMPUS FELLOWSHIP · UNIZIK',600,78);
   ctx.fillStyle='#fff8ef';ctx.font='900 62px Arial';ctx.fillText('RECODE 1.0',600,158);
   ctx.fillStyle='#d6cfc3';ctx.font='700 23px Arial';ctx.fillText('EVENT-DAY ATTENDANCE',600,207);
   ctx.fillStyle='#ed6b2e';ctx.font='900 66px Arial';ctx.fillText((day.label||('DAY '+day.day_number)).toUpperCase(),600,345);
   ctx.fillStyle='#28251f';ctx.font='700 30px Arial';
   const dateLabel=new Date(day.event_date+'T12:00:00').toLocaleDateString('en-NG',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
   ctx.fillText(dateLabel,600,405);
   ctx.fillStyle='#ffffff';ctx.fillRect(110,460,980,980);ctx.drawImage(image,150,500,900,900);
   ctx.fillStyle='#191916';ctx.font='800 27px Arial';ctx.fillText('SCAN THIS CODE FOR DAY '+day.day_number+' ONLY',600,1465);
   canvas.toBlob(blob=>{if(!blob){onNotice('The attendance poster could not be downloaded. Please try again.');return;}const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='recode-1.0-day-'+day.day_number+'-attendance-poster.png';link.click();window.setTimeout(()=>URL.revokeObjectURL(url),1500);},'image/png');
  };
  image.onerror=()=>onNotice('The attendance poster could not be prepared. Please try again.');
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svgMarkup);
 };
 const downloadRegistrationQrPoster=()=>{
  const source=document.getElementById('recode-registration-qr')?.querySelector('svg');
  if(!source){onNotice('The registration QR code is not ready yet.');return;}
  const svg=source.cloneNode(true) as SVGSVGElement;
  svg.setAttribute('width','1200');svg.setAttribute('height','1200');svg.setAttribute('xmlns','http://www.w3.org/2000/svg');
  const svgMarkup=new XMLSerializer().serializeToString(svg);
  const image=new Image();
  image.onload=()=>{
   const canvas=document.createElement('canvas');canvas.width=2400;canvas.height=3200;
   const ctx=canvas.getContext('2d');if(!ctx){onNotice('The registration poster could not be prepared on this device.');return;}
   ctx.fillStyle='#fffaf3';ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.fillStyle='#191916';ctx.fillRect(0,0,canvas.width,580);
   ctx.textAlign='center';
   ctx.fillStyle='#ff9a61';ctx.font='800 42px Arial';ctx.fillText('LIFE OF FAITH CAMPUS FELLOWSHIP · UNIZIK',1200,145);
   ctx.fillStyle='#fff8ef';ctx.font='900 156px Arial';ctx.fillText('RECODE 1.0',1200,335);
   ctx.fillStyle='#d6cfc3';ctx.font='800 58px Arial';ctx.fillText('PUBLIC REGISTRATION',1200,455);
   ctx.fillStyle='#b93619';ctx.font='900 104px Arial';ctx.fillText('SCAN TO REGISTER',1200,825);
   ctx.fillStyle='#49443c';ctx.font='500 48px Arial';ctx.fillText('Open the form on your phone and complete your details.',1200,920);
   ctx.fillStyle='#ffffff';ctx.fillRect(360,1020,1680,1680);ctx.drawImage(image,430,1090,1540,1540);
   ctx.fillStyle='#191916';ctx.font='800 57px Arial';ctx.fillText('COMPLETE YOUR DETAILS · CHOOSE YOUR SKILL',1200,2850);
   ctx.fillStyle='#6f685e';ctx.font='500 42px Arial';ctx.fillText('Scanning opens the form. It does not record attendance.',1200,2950);
   ctx.fillStyle='#b93619';ctx.font='800 42px Arial';ctx.fillText('RECODE 1.0 · LOFCAF · UNIZIK',1200,3100);
   canvas.toBlob(blob=>{
    if(!blob){onNotice('The registration poster could not be downloaded. Please try again.');return;}
    const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='recode-1.0-registration-qr-poster.png';link.click();window.setTimeout(()=>URL.revokeObjectURL(url),1500);
   },'image/png');
  };
  image.onerror=()=>onNotice('The registration poster could not be prepared. Please try again.');
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svgMarkup);
 };
 const downloadDayQr=(day:EventDay)=>downloadQrPoster(day);
 const submitWalkin=async(e:FormEvent)=>{
  e.preventDefault();
  if(!supabase)return;
  const institution=walkinForm.institution.trim();
  if(institution.length<2||institution.length>160){onNotice('Enter the institution (2–160 characters).');return;}
  setWalkinBusy(true);
  const {data,error}=await supabase.rpc('admin_add_walkin_and_checkin',{
   p_full_name:walkinForm.full_name,p_email:walkinForm.email,p_phone:walkinForm.phone,
   p_department:walkinForm.department,p_institution:walkinForm.institution.trim(),
   p_skill_level:walkinForm.skill_level,p_primary_skill_id:walkinForm.primary_skill_id||null,p_other_skill_ids:[],p_day_id:selectedDayId||null
  });
  setWalkinBusy(false);
  if(error||!data?.success){onNotice('The on-site registration could not be saved. Please check the details and try again.');return;}
  setWalkinForm({full_name:'',email:'',phone:'',department:'',institution:'',skill_level:'Beginner',primary_skill_id:''});
  setAttendanceSearch('');
  onNotice('On-site registration saved and attendance recorded.');
  await load();
 };
 const buildGroups=async()=>{
  if(!supabase||!eventId)return;
  if(!window.confirm('Rebuild learning groups? Existing automatic group assignments will be replaced.'))return;
  setGroupsBusy(true);
  const eligible=participants.filter(p=>p.registration_status!=='cancelled');
  if(!eligible.length){onNotice('Register participants before creating learning groups.');setGroupsBusy(false);return;}
  const eligibleById=new Map(eligible.map(person=>[person.id,person]));
  const allInterests=interestRows.filter(row=>eligibleById.has(row.participant_id));
  const participantsWithSavedInterests=new Set(allInterests.map(row=>row.participant_id));
  const fallbackRows=eligible
   .filter(person=>!participantsWithSavedInterests.has(person.id)&&person.primary_skill_id)
   .map(person=>({participant_id:person.id,skill_id:person.primary_skill_id!}));
  const rows=[...allInterests,...fallbackRows];
  if(!rows.length){
   onNotice('No confirmed participants have selected a skill interest yet. They can still register now and choose an area later.');
   setGroupsBusy(false);
   return;
  }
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
   if(clearMembersError){onNotice('The group members could not be updated. Please try again.');setGroupsBusy(false);return;}
   const {error:clearGroupsError}=await supabase.from('recode_learning_groups').delete().eq('event_id',eventId);
   if(clearGroupsError){onNotice('The learning groups could not be updated. Please try again.');setGroupsBusy(false);return;}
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
 const finalEventDate=eventDays.reduce((latest,day)=>day.event_date>latest?day.event_date:latest,'');
 const registrationLockedOpen=!!finalEventDate&&new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Lagos'}).format(new Date())<=finalEventDate;
 const saveEvent=async()=>{if(!supabase||!eventId)return;const {error}=await supabase.from('recode_events').update({venue:eventVenue,registration_open:registrationLockedOpen?true:registrationOpen,flyer_theme:'dark-editorial'}).eq('id',eventId);if(error)onNotice('That change could not be completed. Please try again.');else onNotice('Event settings saved.');};
 const saveSocialLinks=async(e:FormEvent)=>{e.preventDefault();if(!supabase||!eventId)return;const cleaned:SocialLinks={tiktok:'',facebook:'',youtube:'',twitter:'',instagram:''};for(const key of Object.keys(cleaned) as (keyof SocialLinks)[]){const raw=socialLinks[key].trim();if(!raw)continue;try{const url=new URL(raw);if(url.protocol!=='https:'&&url.protocol!=='http:')throw new Error();cleaned[key]=url.href;}catch{onNotice('Enter a complete valid profile URL for '+key+'.');return;}}const {error}=await supabase.from('recode_events').update({social_links:cleaned}).eq('id',eventId);if(error)onNotice('Social profile links could not be saved. Please try again.');else{setSocialLinks(cleaned);onNotice('Social media profiles saved. Empty platforms remain hidden on the website.');}};
 const addProgramme=async(e:FormEvent)=>{e.preventDefault();if(!supabase||!eventId||!programTitle.trim())return;const {error}=await supabase.from('recode_programme_items').insert({event_id:eventId,title:programTitle.trim(),description:programDescription.trim()||null,starts_at:programTime?new Date(programTime).toISOString():null,ends_at:programEndTime?new Date(programEndTime).toISOString():null,location:programLocation.trim()||null,published:true,sort_order:programme.length+1});if(error)onNotice('That change could not be completed. Please try again.');else{setProgramTitle('');setProgramDescription('');setProgramTime('');setProgramEndTime('');setProgramLocation('');onNotice('Programme item published.');await load();}};
 const uploadSpeakerPortrait=async(speakerId:string,file:File,oldPath?:string|null)=>{if(!supabase)return false;if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024){onNotice('Choose a JPG, PNG or WebP image under 8 MB.');return false;}const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg';const path='facilitators/'+speakerId+'/'+Date.now()+'-'+Math.random().toString(36).slice(2)+'.'+ext;const {error:uploadError}=await supabase.storage.from('recode-event-media').upload(path,file,{cacheControl:'31536000',upsert:false,contentType:file.type});if(uploadError){onNotice('The selected image could not be added. Please try again.');return false;}const {error:updateError}=await supabase.from('recode_speakers').update({photo_path:path}).eq('id',speakerId);if(updateError){await supabase.storage.from('recode-event-media').remove([path]);onNotice('Facilitator details could not be saved. Please try again.');return false;}if(oldPath)await supabase.storage.from('recode-event-media').remove([oldPath]);return true;};
 const handleSpeakerPortrait=async(person:Speaker,file:File)=>{setPhotoBusyId(person.id);const ok=await uploadSpeakerPortrait(person.id,file,person.photo_path);setPhotoBusyId('');if(ok){onNotice('Facilitator portrait updated.');await load();}};
 const removeSpeakerPortrait=async(person:Speaker)=>{if(!supabase||!person.photo_path||!window.confirm('Remove this facilitator portrait?'))return;setPhotoBusyId(person.id);const {error}=await supabase.from('recode_speakers').update({photo_path:null}).eq('id',person.id);if(!error)await supabase.storage.from('recode-event-media').remove([person.photo_path]);setPhotoBusyId('');if(error)onNotice('That change could not be completed. Please try again.');else{onNotice('Facilitator portrait removed.');await load();}};
 const addSpeaker=async(e:FormEvent)=>{e.preventDefault();if(!supabase||!eventId||!speakerName.trim())return;const {data:created,error}=await supabase.from('recode_speakers').insert({event_id:eventId,full_name:speakerName.trim(),title:speakerTitle.trim()||null,bio:speakerBio.trim()||null,published:true,sort_order:speakers.length+1}).select('id').single();if(error||!created){onNotice('The facilitator profile could not be created. Please try again.');return;}if(speakerPhotoFile){const ok=await uploadSpeakerPortrait(created.id,speakerPhotoFile);if(!ok){await load();return;}}setSpeakerName('');setSpeakerTitle('');setSpeakerBio('');setSpeakerPhotoFile(null);onNotice('Facilitator profile published.');await load();};
  const saveEventFlyer=async(kind:'artwork'|'main'|'programme'|'partnership',e:FormEvent<HTMLFormElement>)=>{
   e.preventDefault();if(!supabase||!eventId)return;
   const file=kind==='artwork'?eventArtworkFile:kind==='main'?mainFlyerFile:kind==='programme'?programFlyerFile:partnershipFlyerFile;
   if(!file){onNotice('Choose the original event image first.');return;}
   if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024){onNotice('Choose a JPG, PNG or WebP image under 8 MB.');return;}
   const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg';
   const path=(kind==='artwork'?'event-artwork':'flyers/'+kind)+'/'+eventId+'/'+Date.now()+'-'+crypto.randomUUID()+'.'+ext;
   setFlyerUploadBusy(kind);
   const {error:uploadError}=await supabase.storage.from('recode-event-media').upload(path,file,{cacheControl:'31536000',upsert:false,contentType:file.type});
   if(uploadError){setFlyerUploadBusy(null);onNotice('The event image could not be added. Please try again.');return;}
   const oldPath=kind==='artwork'?eventArtworkPath:kind==='main'?mainFlyerPath:kind==='programme'?programFlyerPath:partnershipFlyerPath;
   const values=kind==='artwork'?{event_artwork_path:path}:kind==='main'?{main_flyer_path:path}:kind==='programme'?{program_flyer_path:path}:{partnership_flyer_path:path};
   const updateResult=await supabase.from('recode_events').update(values).eq('id',eventId);
   if(updateResult.error){await supabase.storage.from('recode-event-media').remove([path]);setFlyerUploadBusy(null);onNotice('The image could not be added to the event page. Please try again.');return;}
   if(oldPath)await supabase.storage.from('recode-event-media').remove([oldPath]);
   if(kind==='artwork'){setEventArtworkPath(path);setEventArtworkFile(null);}else if(kind==='main'){setMainFlyerPath(path);setMainFlyerFile(null);}
   else if(kind==='programme'){setProgramFlyerPath(path);setProgramFlyerFile(null);}
   else{setPartnershipFlyerPath(path);setPartnershipFlyerFile(null);}
   setFlyerUploadBusy(null);
   onNotice(kind==='artwork'?'Event artwork published.':kind==='main'?'Main promotional flyer published.':kind==='programme'?'Programme flyer published.':'Partnership information updated.');
  };
  const removeEventFlyer=async(kind:'artwork'|'main'|'programme'|'partnership')=>{
   if(!supabase||!eventId)return;
   const oldPath=kind==='artwork'?eventArtworkPath:kind==='main'?mainFlyerPath:kind==='programme'?programFlyerPath:partnershipFlyerPath;
   const label=kind==='artwork'?'event artwork':kind==='main'?'main promotional flyer':kind==='programme'?'programme':'partnership';
   if(!oldPath||!window.confirm('Remove the current '+label+' image from the website?'))return;
   const values=kind==='artwork'?{event_artwork_path:null}:kind==='main'?{main_flyer_path:null}:kind==='programme'?{program_flyer_path:null}:{partnership_flyer_path:null};
   const updateResult=await supabase.from('recode_events').update(values).eq('id',eventId);
   if(updateResult.error){onNotice('The event image could not be removed. Please try again.');return;}
   if(kind==='artwork'){setEventArtworkPath('');setEventArtworkFile(null);}else if(kind==='main'){setMainFlyerPath('');setMainFlyerFile(null);}
   else if(kind==='programme'){setProgramFlyerPath('');setProgramFlyerFile(null);}
   else{setPartnershipFlyerPath('');setPartnershipFlyerFile(null);}
   const {error:removeError}=await supabase.storage.from('recode-event-media').remove([oldPath]);
   if(removeError)onNotice('The image is no longer shown, but the removal could not be completed. Please contact the event team.');else onNotice('Image removed.');
  };
  const addGalleryImage=async(e:FormEvent)=>{e.preventDefault();if(!supabase||!eventId||!galleryFile)return;if(!['image/jpeg','image/png','image/webp'].includes(galleryFile.type)||galleryFile.size>8*1024*1024){onNotice('Choose a JPG, PNG or WebP image under 8 MB.');return;}setGalleryBusy(true);const ext=galleryFile.type==='image/png'?'png':galleryFile.type==='image/webp'?'webp':'jpg';const path='gallery/'+eventId+'/'+Date.now()+'-'+Math.random().toString(36).slice(2)+'.'+ext;const {error:uploadError}=await supabase.storage.from('recode-event-media').upload(path,galleryFile,{cacheControl:'31536000',upsert:false,contentType:galleryFile.type});if(uploadError){setGalleryBusy(false);onNotice('The selected image could not be added. Please try again.');return;}const {error}=await supabase.from('recode_event_media').insert({event_id:eventId,title:galleryTitle.trim(),alt_text:galleryAltText.trim(),description:galleryDescription.trim()||null,image_path:path,sort_order:eventMedia.length+1,published:true});if(error){await supabase.storage.from('recode-event-media').remove([path]);setGalleryBusy(false);onNotice('That change could not be completed. Please try again.');return;}setGalleryTitle('');setGalleryAltText('');setGalleryDescription('');setGalleryFile(null);setGalleryBusy(false);onNotice('Photo added to the public event gallery.');await load();};
 const deleteGalleryImage=async(item:EventMedia)=>{if(!supabase||!window.confirm('Remove this photo from the public gallery?'))return;const {error}=await supabase.from('recode_event_media').delete().eq('id',item.id);if(error){onNotice('That change could not be completed. Please try again.');return;}await supabase.storage.from('recode-event-media').remove([item.image_path]);onNotice('Gallery photo removed.');await load();};
 const moveGalleryImage=async(item:EventMedia,direction:number)=>{if(!supabase)return;const index=eventMedia.findIndex(x=>x.id===item.id),other=eventMedia[index+direction];if(!other)return;const first=await supabase.from('recode_event_media').update({sort_order:other.sort_order}).eq('id',item.id);const second=await supabase.from('recode_event_media').update({sort_order:item.sort_order}).eq('id',other.id);if(first.error||second.error)onNotice('The photo order could not be updated. Please try again.');else await load();};
 const addPartner=async(e:FormEvent)=>{e.preventDefault();if(!supabase||!eventId||!partnerName.trim())return;if(partnerWebsite&&!/^https:\/\//i.test(partnerWebsite)){onNotice('Use a full https:// website address.');return;}if(partnerLearningUrl&&!/^https:\/\//i.test(partnerLearningUrl)){onNotice('Use a full https:// learning/referral address.');return;}setPartnerBusy(true);let logoPath:string|null=null;if(partnerLogo){if(!['image/jpeg','image/png','image/webp','image/svg+xml'].includes(partnerLogo.type)||partnerLogo.size>5*1024*1024){setPartnerBusy(false);onNotice('Choose a JPG, PNG, WebP or SVG logo under 5 MB.');return;}const ext=partnerLogo.type==='image/svg+xml'?'svg':partnerLogo.type==='image/png'?'png':partnerLogo.type==='image/webp'?'webp':'jpg';logoPath='partners/'+eventId+'/'+Date.now()+'-'+Math.random().toString(36).slice(2)+'.'+ext;const {error:uploadError}=await supabase.storage.from('recode-partner-logos').upload(logoPath,partnerLogo,{cacheControl:'31536000',upsert:false,contentType:partnerLogo.type});if(uploadError){setPartnerBusy(false);onNotice('The selected image could not be added. Please try again.');return;}}const {error}=await supabase.from('recode_partners').insert({event_id:eventId,partner_type:partnerType,name:partnerName.trim(),tagline:partnerTagline.trim()||null,description:partnerDescription.trim()||null,logo_path:logoPath,website_url:partnerWebsite.trim()||null,learning_url:partnerLearningUrl.trim()||null,referral_label:partnerReferralLabel.trim()||null,sponsor_tier:partnerTier,show_on_site:true,show_on_flyer:false,published:false,sort_order:partners.length+1});setPartnerBusy(false);if(error){if(logoPath)await supabase.storage.from('recode-partner-logos').remove([logoPath]);onNotice('That change could not be completed. Please try again.');return;}setPartnerName('');setPartnerType('brand');setPartnerTagline('');setPartnerDescription('');setPartnerWebsite('');setPartnerLearningUrl('');setPartnerReferralLabel('Explore learning opportunities');setPartnerTier('community');setPartnerLogo(null);onNotice('Partner saved as a draft. Review it, then publish when the logo and links are correct.');await load();};
 const updatePartner=async(partner:Partner,patch:Partial<Partner>)=>{if(!supabase)return;const {error}=await supabase.from('recode_partners').update(patch).eq('id',partner.id);if(error)onNotice('That change could not be completed. Please try again.');else{onNotice('Partner settings updated.');await load();}};
 const replacePartnerLogo=async(partner:Partner,file:File)=>{if(!supabase)return;if(!['image/jpeg','image/png','image/webp','image/svg+xml'].includes(file.type)||file.size>5*1024*1024){onNotice('Choose a JPG, PNG, WebP or SVG logo under 5 MB.');return;}const ext=file.type==='image/svg+xml'?'svg':file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg';const path='partners/'+eventId+'/'+Date.now()+'-'+Math.random().toString(36).slice(2)+'.'+ext;const {error:uploadError}=await supabase.storage.from('recode-partner-logos').upload(path,file,{cacheControl:'31536000',upsert:false,contentType:file.type});if(uploadError){onNotice('The selected image could not be added. Please try again.');return;}const {error}=await supabase.from('recode_partners').update({logo_path:path}).eq('id',partner.id);if(error){await supabase.storage.from('recode-partner-logos').remove([path]);onNotice('That change could not be completed. Please try again.');return;}if(partner.logo_path)await supabase.storage.from('recode-partner-logos').remove([partner.logo_path]);onNotice('Partner logo replaced.');await load();};
 const deletePartner=async(partner:Partner)=>{if(!supabase||!window.confirm('Delete '+partner.name+' from the partner list?'))return;const {error}=await supabase.from('recode_partners').delete().eq('id',partner.id);if(error){onNotice('That change could not be completed. Please try again.');return;}if(partner.logo_path)await supabase.storage.from('recode-partner-logos').remove([partner.logo_path]);onNotice('Partner removed.');await load();};
 const exportAttendance=()=>{
  const rows=[['Day','Date','Participant','Email','Confirmation number','Checked in at','Method'],...attendanceRows.map(row=>{const p=participants.find(person=>person.id===row.participant_id);const day=eventDays.find(item=>item.id===row.event_day_id);return[day?.label??'',day?.event_date??'',p?.full_name??'Unknown',p?.email??'',p?.registration_code??'',row.checked_in_at,row.checkin_method];})];
  const csv=rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));const a=document.createElement('a');a.href=url;a.download='recode-1.0-three-day-attendance.csv';a.click();URL.revokeObjectURL(url);
 };
 const exportCsv=()=>{
  const rows=[['Name','Email','Phone','Department','Institution','Experience level','Skill interests','Registration status','Confirmation number'],...filtered.map(p=>[p.full_name,p.email,p.phone,p.department,p.institution??'',p.skill_level,participantSkillNames(p.id),registrationStatusLabel(p.registration_status),p.registration_code])];
  const csv=rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));const a=document.createElement('a');a.href=url;a.download='recode-1.0-registrations.csv';a.click();URL.revokeObjectURL(url);
 };
 const signOut=async()=>{await supabase?.auth.signOut();onClose();};
 const activeParticipantIds=new Set(participants.filter(p=>p.registration_status!=='cancelled').map(p=>p.id));
 const counts=skills.map(s=>({name:s.name,count:interestRows.filter(row=>row.skill_id===s.id&&activeParticipantIds.has(row.participant_id)).length})).filter(s=>s.count).sort((a,b)=>b.count-a.count);
 if(loading)return <div className="admin-workspace"><div className="admin-loading"><LoaderCircle className="spin"/> Opening the organiser dashboard…</div></div>;
 return <div className="admin-workspace"><header className="admin-top"><button className="admin-back" onClick={onClose}><ArrowLeft size={17}/> Back to site</button><div className="admin-brand">RECODE <span>ORGANISER</span></div><div className="admin-user">{signedEmail}<button onClick={signOut} title="Sign out"><LogOut size={16}/></button></div></header>
 <div className="admin-main"><div className="admin-welcome"><div><span className="section-kicker">RECODE 1.0 / ORGANISER DASHBOARD</span><h1>Good to have you<br/>back<span>.</span></h1><p>One view of your people, programme and event day.</p></div><button className="admin-refresh" onClick={()=>void load()}><RefreshCw size={15}/> Refresh</button></div>
 <div className="admin-stats"><div><span>TOTAL REGISTERED</span><strong>{confirmed}</strong><small>Non-cancelled registrations</small></div><div><span>UNIQUE ATTENDEES</span><strong>{uniqueAttendees}</strong><small>Official event attendance</small></div><div><span>DAILY ATTENDANCE RECORDS</span><strong>{attendanceRows.length}</strong><small>Across all three days</small></div><div><span>DAILY RECORDS LEFT</span><strong>{Math.max(0,confirmed*3-attendanceRows.length)}</strong><small>Out of {confirmed*3} possible</small></div><div><span>ALL THREE DAYS</span><strong>{fullyAttendedCount}</strong><small>Participants present every day</small></div><div><span>SKILL AREAS</span><strong>{counts.length}</strong><small>With participants</small></div><div><span>NO PREFERENCE YET</span><strong>{noPreference}</strong><small>Still exploring</small></div><div><span>ATTENDANCE RATE</span><strong>{attendanceRate}%</strong><small>Of confirmed places</small></div></div>
 <nav className="admin-tabs">{([['overview','Overview',BarChart3],['registrations','Registrations',Users],['interests','Skill interests',Sparkles],['groups','Learning groups',Layers3],['registrationqr','Registration QR',Share2],['attendance','Attendance',QrCode],['programme','Programme',CalendarDays],['media','Photos & media',ImagePlus],['partners','Partnerships',Handshake],['social','Social media',Share2]] as const).map(([id,label,Icon])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><Icon size={16}/>{label}</button>)}</nav>
 {tab==='overview'&&<section className="management-overview">
  <div className="overview-columns">
   <article className="admin-panel overview-pipeline"><div className="panel-head"><div><h2>Registration overview</h2><p>See how your participant list is progressing.</p></div></div>
    <div className="pipeline-row"><span>Total registered</span><strong>{confirmed}</strong></div>
    <div className="pipeline-row"><span>Total attendees (unique)</span><strong>{uniqueAttendees}</strong></div>
    <div className="pipeline-row"><span>Official daily attendance</span><strong>{attendanceRows.length}</strong></div>
    <div className="pipeline-row"><span>Daily records remaining</span><strong>{Math.max(0,confirmed*3-attendanceRows.length)}</strong></div>
    <div className="pipeline-row"><span>Cancelled registrations</span><strong>{cancelled}</strong></div>
    <div className="pipeline-row"><span>On-site registrations</span><strong>{participants.filter(p=>p.is_walk_in).length}</strong></div>
    <button className="export-btn" onClick={()=>setTab('registrations')}>Manage registrations <ArrowRight size={14}/></button>
   </article>
   <article className="admin-panel overview-interests"><div className="panel-head"><div><h2>Most selected interests</h2><p>All participant preferences, including additional interests.</p></div></div>
    {counts.slice(0,6).map((item,index)=><div className="overview-interest-row" key={item.name}><span>{String(index+1).padStart(2,'0')}</span><div><strong>{item.name}</strong><div className="overview-interest-track"><i style={{width:(item.count/Math.max(1,participants.length))*100+'%'}}/></div></div><b>{item.count}</b></div>)}
    {!counts.length&&<div className="empty-state">Skill interests will appear here as participants choose them.</div>}
    <button className="export-btn" onClick={()=>setTab('interests')}>View all interests <ArrowRight size={14}/></button>
   </article>
  </div>
  <article className="admin-panel overview-attendance"><div><span className="section-kicker">OFFICIAL EVENT ATTENDANCE</span><h2>{uniqueAttendees} attendees from {confirmed} registered participants</h2><p>{attendanceRows.length} attendance records saved across three days. Practice scans are saved separately and are not counted as event attendance. Current overall completion: {attendanceRate}%.</p></div><button className="button button-dark" onClick={()=>setTab('attendance')}><QrCode size={16}/> Manage attendance</button></article>
 </section>}
 {tab==='registrations'&&<section className="admin-panel"><div className="panel-head"><div><h2>Participant registrations</h2><p>Manage participant details and registrations.</p></div><button className="export-btn" onClick={exportCsv}><Download size={15}/> Download spreadsheet</button></div><div className="table-tools"><div className="admin-search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, email, phone or skill"/></div><select className="registration-status-filter" value={registrationFilter} onChange={e=>setRegistrationFilter(e.target.value)}><option value="all">All registrations</option><option value="pending">Pending (legacy)</option><option value="confirmed">Confirmed</option><option value="cancelled">Cancelled</option></select><span>{filtered.length} of {participants.length}</span></div><div className="participant-list">{filtered.map(p=><article className="participant-row" key={p.id}><div className="participant-avatar">{p.full_name.split(/\s+/).slice(0,2).map(n=>n[0]).join('').toUpperCase()}</div><div className="participant-info"><strong>{p.full_name}</strong><span>{p.email} · {p.phone}</span><small>{participantSkillNames(p.id)} · {p.skill_level}{p.is_walk_in?' · On-site':''}</small></div><span className={'status-pill '+p.registration_status}>{registrationStatusLabel(p.registration_status)}</span><div className="participant-actions"><button className="pass-btn" onClick={()=>setSelectedParticipant(p)}><Eye size={14}/> Details</button>{p.registration_status!=='cancelled'&&<button className="icon-action" title="Cancel registration" onClick={()=>void cancel(p)}><X size={15}/></button>}</div></article>)}{!filtered.length&&<div className="empty-state">No registrations found yet.</div>}</div></section>}
 {tab==='interests'&&<section className="admin-panel"><div className="panel-head"><div><h2>Skill interest overview</h2><p>See where participant curiosity is gathering.</p></div></div><div className="interest-list">{counts.map((s,i)=><div className="interest-row" key={s.name}><span>{String(i+1).padStart(2,'0')}</span><strong>{s.name}</strong><div className="interest-track"><i style={{width:(s.count/Math.max(1,confirmed,pending))*100+'%'}}/></div><b>{s.count}</b></div>)}</div></section>}
 {tab==='groups'&&<section className="admin-panel"><div className="panel-head"><div><h2>Learning groups</h2><p>Group confirmed participants by the skill areas they selected and their experience level.</p></div><button className="export-btn" onClick={()=>void buildGroups()} disabled={groupsBusy}>{groupsBusy?<LoaderCircle className="spin"/>:<Layers3 size={15}/>} Create groups</button></div><p className="group-note">Participants are grouped by selected skill areas and experience level. Popular areas become shared sessions; smaller interests become focused breakouts.</p><div className="learning-group-list">{learningGroups.map(g=><article key={g.id}><div><strong>{g.name}</strong><p>{g.description}</p></div><span>{g.capacity??0} participants</span></article>)}{!learningGroups.length&&<div className="empty-state">No learning groups created yet.</div>}</div></section>}
 {tab==='programme'&&<section className="admin-panel"><div className="panel-head"><div><h2>Programme & event details</h2><p>Keep the public page current as the event comes together.</p></div></div><div className="programme-admin-settings"><label>Venue<input value={eventVenue} onChange={e=>setEventVenue(e.target.value)} placeholder="Venue name or announcement"/></label><label className="registration-toggle"><input type="checkbox" checked={registrationLockedOpen||registrationOpen} disabled={registrationLockedOpen} onChange={e=>setRegistrationOpen(e.target.checked)}/> Registration is open</label>{registrationLockedOpen&&<p className="group-note">Registration stays open throughout all event days. This setting can only be closed after the final event day.</p>}<div className="brand-colour-note"><span>Flyer colours</span><strong>RECODE orange & dark</strong></div><button className="export-btn" onClick={()=>void saveEvent()}>Save event settings</button></div><section className="event-flyer-manager main-event-flyer-manager">
  <div className="event-flyer-manager-heading"><div><h3>Event artwork</h3><p>Homepage visual for the event itself. This is a separate asset from the promotional flyer below.</p></div><span className="checkin-tag">HOMEPAGE</span></div>
  {eventArtworkPath&&supabase&&<div className="event-flyer-admin-preview"><img src={supabase.storage.from('recode-event-media').getPublicUrl(eventArtworkPath).data.publicUrl} alt="Current event artwork"/></div>}
  <form className="event-flyer-upload-form" onSubmit={e=>void saveEventFlyer('artwork',e)}>
   <label>Choose event artwork<input type="file" accept="image/jpeg,image/png,image/webp" required onChange={e=>setEventArtworkFile(e.target.files?.[0]??null)}/></label>
   {eventArtworkFile&&<span className="selected-photo-name">{eventArtworkFile.name}</span>}
   <small>JPG, PNG or WebP · Maximum 8 MB</small>
   <div className="event-flyer-actions"><button className="button button-dark" disabled={flyerUploadBusy!==null||!eventArtworkFile}>{flyerUploadBusy==='artwork'?<LoaderCircle className="spin"/>:<Upload size={15}/>} {eventArtworkPath?'Replace event artwork':'Publish event artwork'}</button>{eventArtworkPath&&<button type="button" className="media-remove-link" disabled={flyerUploadBusy!==null} onClick={()=>void removeEventFlyer('artwork')}><Trash2 size={14}/> Remove event artwork</button>}</div>
  </form>
 </section>
 <section className="event-flyer-manager">
  <div className="event-flyer-manager-heading"><div><h3>Main promotional flyer</h3><p>Separate shareable flyer visitors can open, download and share. It does not replace the homepage event artwork.</p></div><span className="checkin-tag">SHAREABLE FLYER</span></div>
  {mainFlyerPath&&supabase&&<div className="event-flyer-admin-preview"><img src={supabase.storage.from('recode-event-media').getPublicUrl(mainFlyerPath).data.publicUrl} alt="Current main promotional flyer"/></div>}
  <form className="event-flyer-upload-form" onSubmit={e=>void saveEventFlyer('main',e)}>
   <label>Choose main promotional flyer<input type="file" accept="image/jpeg,image/png,image/webp" required onChange={e=>setMainFlyerFile(e.target.files?.[0]??null)}/></label>
   {mainFlyerFile&&<span className="selected-photo-name">{mainFlyerFile.name}</span>}
   <small>JPG, PNG or WebP · Maximum 8 MB</small>
   <div className="event-flyer-actions"><button className="button button-dark" disabled={flyerUploadBusy!==null||!mainFlyerFile}>{flyerUploadBusy==='main'?<LoaderCircle className="spin"/>:<Upload size={15}/>} {mainFlyerPath?'Replace main flyer':'Publish main flyer'}</button>{mainFlyerPath&&<button type="button" className="media-remove-link" disabled={flyerUploadBusy!==null} onClick={()=>void removeEventFlyer('main')}><Trash2 size={14}/> Remove main flyer</button>}</div>
  </form>
 </section>
 <section className="event-flyer-manager">
  <div className="event-flyer-manager-heading"><div><h3>Official programme flyer</h3><p>Upload the original portrait flyer. The public page displays this image as supplied, without text or design overlays.</p></div><span className="checkin-tag">ORIGINAL ARTWORK</span></div>
  {programFlyerPath&&supabase&&<div className="event-flyer-admin-preview"><img src={supabase.storage.from('recode-event-media').getPublicUrl(programFlyerPath).data.publicUrl} alt="Current official programme flyer"/></div>}
  <form className="event-flyer-upload-form" onSubmit={e=>void saveEventFlyer('programme',e)}>
   <label>Choose original programme flyer<input type="file" accept="image/jpeg,image/png,image/webp" required onChange={e=>setProgramFlyerFile(e.target.files?.[0]??null)}/></label>
   {programFlyerFile&&<span className="selected-photo-name">{programFlyerFile.name}</span>}
   <small>Portrait JPG, PNG or WebP · Maximum 8 MB</small>
   <div className="event-flyer-actions"><button className="button button-dark" disabled={flyerUploadBusy!==null||!programFlyerFile}>{flyerUploadBusy==='programme'?<LoaderCircle className="spin"/>:<Upload size={15}/>} {programFlyerPath?'Replace programme flyer':'Upload programme flyer'}</button>{programFlyerPath&&<button type="button" className="media-remove-link" disabled={flyerUploadBusy!==null} onClick={()=>void removeEventFlyer('programme')}><Trash2 size={14}/> Remove current flyer</button>}</div>
  </form>
 </section><section className="event-poster-qr daily-event-qrs"><div><span className="section-kicker">DAILY ATTENDANCE POSTERS</span><h3>Three days, three attendance codes</h3><p>Print or display the matching day's attendance code at the venue. Participants open My RECODE and scan it. Each code records attendance for one day.</p></div><div className="event-day-qr-grid">{eventDays.map(day=><article className="event-day-qr-card" key={day.id}><div><strong>{day.label}</strong><span>{new Date(day.event_date+"T12:00:00").toLocaleDateString("en-NG",{day:"numeric",month:"short",year:"numeric"})}</span></div><div className="event-checkin-qr" id={'recode-day-qr-'+day.day_number}><QRCodeSVG value={day.qr_token} size={240} level="H" includeMargin/></div><button type="button" className="export-btn" onClick={()=>void downloadDayQr(day)}><Download size={14}/> Download Day {day.day_number} poster</button></article>)}</div></section><div className="programme-admin-grid"><form className="programme-admin-form" onSubmit={addProgramme}><h3><CalendarDays size={17}/> Add programme item</h3><label>Session title<input required value={programTitle} onChange={e=>setProgramTitle(e.target.value)} placeholder="e.g. Opening session"/></label><label>Start time<input type="datetime-local" value={programTime} onChange={e=>setProgramTime(e.target.value)}/></label><label>End time<input type="datetime-local" value={programEndTime} onChange={e=>setProgramEndTime(e.target.value)}/></label><label>Session location<input value={programLocation} onChange={e=>setProgramLocation(e.target.value)} placeholder="Room or venue area"/></label><label>Short description<textarea rows={3} value={programDescription} onChange={e=>setProgramDescription(e.target.value)} placeholder="What participants can expect"/></label><button className="button button-dark">Publish session</button></form><form className="programme-admin-form" onSubmit={addSpeaker}><h3><Mic2 size={17}/> Add speaker / facilitator</h3><label>Full name<input required value={speakerName} onChange={e=>setSpeakerName(e.target.value)} placeholder="Speaker name"/></label><label>Role / expertise<input value={speakerTitle} onChange={e=>setSpeakerTitle(e.target.value)} placeholder="e.g. Product Designer"/></label><label>Short bio<textarea rows={3} value={speakerBio} onChange={e=>setSpeakerBio(e.target.value)} placeholder="A short introduction"/></label><label>Portrait photo (optional)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setSpeakerPhotoFile(e.target.files?.[0]??null)}/></label><button className="button button-dark">Publish profile</button></form></div><div className="content-admin-list"><h3>Published programme ({programme.length})</h3>{programme.map(item=><div key={item.id}><strong>{item.title}</strong><span>{item.starts_at?new Date(item.starts_at).toLocaleString():'Time TBA'}{item.location?' · '+item.location:''}</span></div>)}<h3>Published speakers ({speakers.length})</h3>{speakers.map(person=><div key={person.id}><strong>{person.full_name}</strong><span>{person.title}</span></div>)}</div></section>}
 {tab==='partners'&&<section className="admin-panel partner-admin-panel"><div className="panel-head"><div><h2>Partnerships & sponsors</h2><p>Manage supporting brands, individuals, sponsor visibility and participant learning referrals.</p></div><span className="checkin-tag"><Handshake size={15}/> PARTNER RELATIONS</span></div><div className="partner-admin-intro"><strong>How partner placements work</strong><p>Drafts stay private. Publish a partner to show its logo and offer on the website. Tick flyer placement to include its logo on participants’ “Count Me In” event flyers. Only add referral links that the partner has approved.</p></div>
  <section className="event-flyer-manager partnership-flyer-manager">
   <div className="event-flyer-manager-heading"><div><h3>Official partnership flyer</h3><p>This is a separate original flyer for the Partnerships section. It does not replace partner logos or circular brand marks.</p></div><span className="checkin-tag">PARTNERSHIP ARTWORK</span></div>
   {partnershipFlyerPath&&supabase&&<div className="event-flyer-admin-preview"><img src={supabase.storage.from('recode-event-media').getPublicUrl(partnershipFlyerPath).data.publicUrl} alt="Current official partnership flyer"/></div>}
   <form className="event-flyer-upload-form" onSubmit={e=>void saveEventFlyer('partnership',e)}>
    <label>Choose original partnership flyer<input type="file" accept="image/jpeg,image/png,image/webp" required onChange={e=>setPartnershipFlyerFile(e.target.files?.[0]??null)}/></label>
    {partnershipFlyerFile&&<span className="selected-photo-name">{partnershipFlyerFile.name}</span>}
    <small>Original JPG, PNG or WebP · Maximum 8 MB</small>
    <div className="event-flyer-actions"><button className="button button-dark" disabled={flyerUploadBusy!==null||!partnershipFlyerFile}>{flyerUploadBusy==='partnership'?<LoaderCircle className="spin"/>:<Upload size={15}/>} {partnershipFlyerPath?'Replace partnership flyer':'Upload partnership flyer'}</button>{partnershipFlyerPath&&<button type="button" className="media-remove-link" disabled={flyerUploadBusy!==null} onClick={()=>void removeEventFlyer('partnership')}><Trash2 size={14}/> Remove current flyer</button>}</div>
   </form>
  </section><form className="partner-create-form" onSubmit={addPartner}><h3><Handshake size={17}/> Add a brand or individual partner</h3><div className="partner-form-grid"><label>Partner / brand name<input required value={partnerName} onChange={e=>setPartnerName(e.target.value)} placeholder="Organisation or person's name"/></label><label>Partner type<select value={partnerType} onChange={e=>setPartnerType(e.target.value)}><option value="brand">Brand / organisation</option><option value="individual">Individual sponsor</option><option value="community">Community / learning partner</option></select></label><label>Partnership level<select value={partnerTier} onChange={e=>setPartnerTier(e.target.value)}><option value="lead">Lead partner</option><option value="gold">Gold partner</option><option value="supporting">Supporting partner</option><option value="community">Community partner</option><option value="learning">Learning partner</option></select></label><label>Tagline<input value={partnerTagline} onChange={e=>setPartnerTagline(e.target.value)} placeholder="Short brand message"/></label><label>Website URL<input type="url" value={partnerWebsite} onChange={e=>setPartnerWebsite(e.target.value)} placeholder="https://example.com"/></label><label>Learning / referral URL<input type="url" value={partnerLearningUrl} onChange={e=>setPartnerLearningUrl(e.target.value)} placeholder="https://example.com/learn"/></label><label>Referral button label<input value={partnerReferralLabel} onChange={e=>setPartnerReferralLabel(e.target.value)} placeholder="Explore courses"/></label><label>Logo file<input type="file" accept="image/jpeg,image/png,image/webp,image/svg+xml" onChange={e=>setPartnerLogo(e.target.files?.[0]??null)}/></label></div><label>What they offer<textarea rows={3} value={partnerDescription} onChange={e=>setPartnerDescription(e.target.value)} placeholder="Scholarships, discounts, courses, mentorship, equipment or support offered to participants"/></label><small>Logos: JPG, PNG, WebP or SVG · maximum 5 MB. New partners are saved as drafts until reviewed.</small><button className="button button-dark" disabled={partnerBusy}>{partnerBusy?<LoaderCircle className="spin"/>:<Upload size={15}/>} Save partner draft</button></form><section className="partner-manage-list"><div className="media-section-heading"><div><h3>Partner directory</h3><p>{partners.filter(p=>p.published).length} published · {partners.filter(p=>!p.published).length} drafts</p></div></div>{partners.map(partner=><article className="partner-admin-card" key={partner.id}><div className="partner-admin-logo">{partner.logo_path?<img src={supabase?.storage.from('recode-partner-logos').getPublicUrl(partner.logo_path).data.publicUrl} alt={partner.name}/>:<Handshake size={22}/>}</div><div className="partner-admin-details"><strong>{partner.name}</strong><small>{partner.partner_type} · {partner.sponsor_tier} · {partner.tagline||'No tagline'}</small><div className="partner-admin-links">{partner.website_url&&<a href={partner.website_url} target="_blank" rel="noreferrer">Website <ExternalLink size={12}/></a>}{partner.learning_url&&<a href={partner.learning_url} target="_blank" rel="noreferrer">Learning link <ExternalLink size={12}/></a>}</div><div className="partner-admin-controls"><label className="media-upload-link"><Upload size={13}/> Replace logo<input type="file" accept="image/jpeg,image/png,image/webp,image/svg+xml" onChange={e=>{const file=e.target.files?.[0];if(file)void replacePartnerLogo(partner,file);e.currentTarget.value='';}}/></label><label><input type="checkbox" checked={partner.show_on_site} onChange={e=>void updatePartner(partner,{show_on_site:e.target.checked})}/> Show on website</label><label><input type="checkbox" checked={partner.show_on_flyer} onChange={e=>void updatePartner(partner,{show_on_flyer:e.target.checked})}/> Show on flyers</label><label><input type="checkbox" checked={partner.published} onChange={e=>void updatePartner(partner,{published:e.target.checked})}/> Published</label><button type="button" className="media-remove-link" onClick={()=>void deletePartner(partner)}><Trash2 size={13}/> Delete</button></div></div></article>)}{!partners.length&&<div className="media-empty-state"><Handshake size={27}/><strong>No partners added yet</strong><span>New brands and individuals will appear here as drafts.</span></div>}</section></section>}
 {tab==='social'&&<section className="admin-panel social-settings-panel"><div className="panel-head"><div><h2>Social media profiles</h2><p>Add the official RECODE / LOFCAF profile URLs. Only saved profiles appear on the public website.</p></div><span className="checkin-tag"><Share2 size={15}/> PUBLIC LINKS</span></div><form className="social-admin-form" onSubmit={saveSocialLinks}><div className="social-admin-grid">{([['tiktok','TikTok','https://www.tiktok.com/@yourpage'],['facebook','Facebook','https://www.facebook.com/yourpage'],['youtube','YouTube','https://www.youtube.com/@yourchannel'],['twitter','Twitter / X','https://x.com/yourpage'],['instagram','Instagram','https://www.instagram.com/yourpage']] as const).map(([key,label,placeholder])=><label key={key}><span>{label}</span><input type="url" value={socialLinks[key]} onChange={e=>setSocialLinks(old=>({...old,[key]:e.target.value}))} placeholder={placeholder}/></label>)}</div><p className="social-admin-note">Leave a platform empty to hide its icon from visitors. Links open in a new tab.</p><button className="button button-dark" type="submit"><Share2 size={15}/> Save social profiles</button></form></section>}
 {tab==='media'&&<section className="admin-panel media-library-panel"><div className="panel-head"><div><h2>Photos & visual identity</h2><p>Manage facilitator portraits and the photographs displayed on the public RECODE page.</p></div><span className="checkin-tag"><ImagePlus size={15}/> PHOTO COLLECTION</span></div><section className="media-manager-section"><div className="media-section-heading"><div><h3>Facilitator portraits</h3><p>Upload a clear head-and-shoulders photo for each teacher. The portrait appears beside their name on the public page.</p></div><span>{speakers.filter(s=>s.photo_path).length}/{speakers.length} portraits added</span></div><div className="facilitator-admin-list">{speakers.map(person=><article className="facilitator-admin-row" key={person.id}><div className="facilitator-admin-thumb">{person.photo_path?<img src={supabase?.storage.from('recode-event-media').getPublicUrl(person.photo_path).data.publicUrl} alt={person.full_name}/>:<span>{person.full_name.trim().split(/\s+/).slice(0,2).map(n=>n[0]).join('').toUpperCase()}</span>}</div><div className="facilitator-admin-info"><strong>{person.full_name}</strong><small>{person.title||'Facilitator'}</small><div className="facilitator-admin-actions"><label className="media-upload-link"><Upload size={14}/>{person.photo_path?'Replace portrait':'Upload portrait'}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={photoBusyId===person.id} onChange={e=>{const f=e.target.files?.[0];if(f)void handleSpeakerPortrait(person,f);e.currentTarget.value='';}}/></label>{person.photo_path&&<button type="button" className="media-remove-link" disabled={photoBusyId===person.id} onClick={()=>void removeSpeakerPortrait(person)}><Trash2 size={13}/> Remove</button>}{photoBusyId===person.id&&<span className="media-uploading">Uploading…</span>}</div></div></article>)}</div></section><section className="media-manager-section"><div className="media-section-heading"><div><h3>Event photo wall</h3><p>Add workshop, campus, preparation and event-day images. Published photographs appear in the photo wall on the public website.</p></div><span>{eventMedia.length} photos</span></div><div className="media-upload-layout"><form className="media-upload-form" onSubmit={addGalleryImage}><label>Choose photo<input type="file" accept="image/jpeg,image/png,image/webp" required onChange={e=>setGalleryFile(e.target.files?.[0]??null)}/></label>{galleryFile&&<div className="selected-photo-name">{galleryFile.name}</div>}<label>Photo title<input required value={galleryTitle} onChange={e=>setGalleryTitle(e.target.value)} placeholder="e.g. Learning in action"/></label><label>Describe the image for accessibility<input required value={galleryAltText} onChange={e=>setGalleryAltText(e.target.value)} placeholder="Who or what is shown?"/></label><label>Caption (optional)<textarea rows={3} value={galleryDescription} onChange={e=>setGalleryDescription(e.target.value)} placeholder="A short caption"/></label><small>JPG, PNG or WebP · Maximum 8 MB per image.</small><button className="button button-dark" disabled={galleryBusy||!galleryFile}>{galleryBusy?<LoaderCircle className="spin"/>:<Upload size={15}/>} Publish photo</button></form><div className="gallery-admin-grid">{eventMedia.map((item,i)=><article className="gallery-admin-card" key={item.id}><img src={supabase?.storage.from('recode-event-media').getPublicUrl(item.image_path).data.publicUrl} alt={item.alt_text}/><div><strong>{item.title}</strong><small>{item.description||item.alt_text}</small><div className="gallery-admin-actions"><button type="button" disabled={i===0} onClick={()=>void moveGalleryImage(item,-1)} aria-label="Move photo earlier"><ChevronUp size={15}/></button><button type="button" disabled={i===eventMedia.length-1} onClick={()=>void moveGalleryImage(item,1)} aria-label="Move photo later"><ChevronDown size={15}/></button><button type="button" className="danger" onClick={()=>void deleteGalleryImage(item)} aria-label="Delete photo"><Trash2 size={14}/></button></div></div></article>)}{!eventMedia.length&&<div className="media-empty-state"><ImagePlus size={28}/><strong>No event photographs yet</strong><span>Upload the first photo to start the public gallery.</span></div>}</div></div></section></section>}
 {tab==='registrationqr'&&<section className="admin-panel"><div className="panel-head"><div><span className="section-kicker">PUBLIC REGISTRATION · SHARE BEFORE THE EVENT</span><h2>Registration QR code</h2><p>Anyone can scan this code to open the RECODE registration form directly.</p></div><span className="checkin-tag"><QrCode size={15}/> REGISTRATION</span></div><div className="event-poster-qr"><div><strong>RECODE 1.0 · REGISTRATION LINK</strong><h3>Scan to register for RECODE 1.0</h3><p>The code opens the form. Each person must still enter their details, add their profile photo, choose their skill area and submit. Scanning does not create a registration or record attendance.</p><button type="button" className="export-btn" onClick={downloadRegistrationQrPoster}><Download size={14}/> Download print-ready QR poster</button><p><a href={registrationQrUrl} target="_blank" rel="noreferrer">Open the registration form</a></p></div><div className="event-checkin-qr" id="recode-registration-qr"><QRCodeSVG value={registrationQrUrl} size={280} level="H" includeMargin/></div></div><p className="group-note">Use this code on the event banner, posters and handouts. Keep the separate Attendance QR for event-day check-in.</p></section>}
 {tab==='attendance'&&<section className="admin-panel"><div className="panel-head"><div><h2>Event-day attendance</h2><p>Participants scan the attendance code for the current day in My RECODE. The event team can search registrations or add guests who arrive on the day.</p></div><span className="checkin-tag"><QrCode size={15}/> PHONE ATTENDANCE</span></div>
  <div className="attendance-day-tabs">{eventDays.map(day=><button type="button" key={day.id} className={selectedDayId===day.id?'attendance-day-tab active':'attendance-day-tab'} onClick={()=>setSelectedDayId(day.id)}><strong>{day.label}</strong><span>{new Date(day.event_date+'T12:00:00').toLocaleDateString('en-NG',{day:'numeric',month:'short'})}</span><b>{attendanceRows.filter(row=>row.event_day_id===day.id).length}/{confirmed}</b></button>)}</div>
  
  <div className="daily-attendance-summary"><strong>{selectedDay?.label??'Select a day'} attendance</strong><span>{dayAttendanceRows.length} present · {Math.max(0,confirmed-dayAttendanceRows.length)} not yet recorded</span></div>
  <div className="attendance-tools-grid">
   <div className="manual-checkin-box"><h3><Search size={19}/> Find a participant</h3><p>Use this only when a participant needs help. Most participants will scan the daily attendance code in My RECODE.</p><input value={attendanceSearch} onChange={e=>setAttendanceSearch(e.target.value)} placeholder="Search name, email, phone or confirmation number"/>{attendanceSearch.trim().length>=2&&<div className="manual-checkin-results">{checkInMatches.map(person=><div className="manual-checkin-result" key={person.id}><div><strong>{person.full_name}</strong><small>{person.email} · {person.phone}</small><small>{person.registration_code} · {registrationStatusLabel(person.registration_status)}</small></div>{checkedInIds.has(person.id)?<span className="account-checked-label">Present</span>:<button className="pass-btn" disabled={person.registration_status!=='confirmed'||!selectedDayId} onClick={()=>void markAttendance(person.id,person.full_name)}>{person.registration_status==='confirmed'?'Mark present':'Confirm first'}</button>}</div>)}{!checkInMatches.length&&<div className="empty-state">No matching participant found.</div>}</div>}</div>
   </div>
   <section className="walkin-registration-box"><div><span className="section-kicker">ON-SITE GUESTS</span><h3>Register a guest on arrival</h3><p>For guests who arrive without registering online. Their details are saved and their attendance is recorded for the selected day.</p></div><form onSubmit={submitWalkin} className="walkin-form">
   <div className="walkin-form-grid"><label>Full name *<input required value={walkinForm.full_name} onChange={e=>setWalkinForm(old=>({...old,full_name:e.target.value}))} placeholder="Participant full name"/></label><label>Email address *<input required type="email" value={walkinForm.email} onChange={e=>setWalkinForm(old=>({...old,email:e.target.value}))} placeholder="name@example.com"/></label><label>Phone number *<input required value={walkinForm.phone} onChange={e=>setWalkinForm(old=>({...old,phone:e.target.value}))} placeholder="+234..."/></label><label>Department / field *<input required value={walkinForm.department} onChange={e=>setWalkinForm(old=>({...old,department:e.target.value}))} placeholder="e.g. Computer Science"/></label><label>Institution *<input required maxLength={160} value={walkinForm.institution} onChange={e=>setWalkinForm(old=>({...old,institution:e.target.value}))} placeholder="School, organisation or community"/></label><label>Experience level<select value={walkinForm.skill_level} onChange={e=>setWalkinForm(old=>({...old,skill_level:e.target.value}))}><option>Beginner</option><option>Some experience</option><option>Intermediate</option><option>Advanced</option></select></label><label>Preferred skill area<select value={walkinForm.primary_skill_id} onChange={e=>setWalkinForm(old=>({...old,primary_skill_id:e.target.value}))}><option value="">No preference yet</option>{skills.map(skill=><option key={skill.id} value={skill.id}>{skill.name}</option>)}</select></label></div>
   <button className="button button-dark" disabled={walkinBusy||!selectedDayId}>{walkinBusy?<LoaderCircle className="spin"/>:<Users size={16}/>} Save guest and record attendance</button>
  </form></section>
  <div className="attendance-records"><div className="panel-head"><div><h3>Attendance register</h3><p>{dayAttendanceRows.length} attendance records for {selectedDay?.label??'the selected day'}</p></div><button className="export-btn" onClick={exportAttendance}><Download size={14}/> Export attendance</button></div>{dayAttendanceRows.slice(0,60).map(row=>{const person=participants.find(p=>p.id===row.participant_id);return <div className="attendance-record" key={row.participant_id+'-'+row.event_day_id}><div><strong>{person?.full_name??'Participant'}</strong><small>{person?.registration_code??''} · {row.checkin_method==='self_scan'?'Participant phone scan':'Attendance recorded by the event team'}</small></div><time>{new Date(row.checked_in_at).toLocaleString('en-NG',{timeZone:'Africa/Lagos'})}</time></div>})}{!dayAttendanceRows.length&&<div className="empty-state">No attendance has been recorded for this day yet.</div>}</div><p className="group-note">Each participant can be marked present once per day. Their attendance on the other two days is recorded independently.</p></section>}
 </div>
 {selectedParticipant&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setSelectedParticipant(null)}}><div className="participant-detail-modal"><button className="modal-close" onClick={()=>setSelectedParticipant(null)}><X/></button><span className="section-kicker">PARTICIPANT / {selectedParticipant.registration_code}</span><h2>{selectedParticipant.full_name}</h2><span className={'status-pill '+selectedParticipant.registration_status}>{registrationStatusLabel(selectedParticipant.registration_status)}</span>{selectedParticipant.photo_path&&supabase&&<img className="participant-detail-photo" src={supabase.storage.from('recode-profile-photos').getPublicUrl(selectedParticipant.photo_path).data.publicUrl} alt={selectedParticipant.full_name}/>}<div className="participant-detail-grid"><div><small>EMAIL</small><strong>{selectedParticipant.email}</strong></div><div><small>PHONE</small><strong>{selectedParticipant.phone}</strong></div><div><small>DEPARTMENT / FIELD</small><strong>{selectedParticipant.department}</strong></div><div><small>INSTITUTION</small><strong>{selectedParticipant.institution||'Not provided'}</strong></div><div><small>REGISTRATION TYPE</small><strong>{selectedParticipant.is_walk_in?'On-site registration':'Online registration'}</strong></div><div><small>SKILL INTERESTS</small><strong>{participantSkillNames(selectedParticipant.id)}</strong></div><div><small>EXPERIENCE</small><strong>{selectedParticipant.skill_level}</strong></div></div><div className="participant-expectations"><small>WHAT THEY HOPE TO GAIN</small><p>{selectedParticipant.expectations}</p></div></div></div>}
 </div>;
}
