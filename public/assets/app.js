'use strict';
const REVIEW = document.documentElement.dataset.review === 'true';
const $ = id => document.getElementById(id);
const esc = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const divisions=[['SIM','Simulator'],['DRN','Drone'],['MRO','MRO'],['FTO','FTO'],['AELP','AELP']];
const modules=[
 ['overview','⌂','Overview','Group performance and work queue'],
 ['seo','⌕','SEO Centre','Technical audits, search intelligence and reporting'],
 ['website','▤','Website Studio','Page, metadata, sitemap and site utilities'],
 ['leads','◎','Lead Intelligence','Source-driven prospects, automation and CRM'],
 ['content','✎','Content Studio','Hybrid provider drafts and approvals'],
 ['marketing','◈','Marketing Hub','Campaign calendar, tracking and tasks'],
 ['reports','▥','Reports & MIS','Exports, audit history and management reports'],
 ['market','▥','Market Intelligence','City/state evidence, demand and expansion scenarios'],
 ['discovery','◎','Opportunity Discovery','Approved research sources and import workflows'],
 ['creative','▤','Creative & Video','Local media editing and responsive source preview'],
 ['catalogue','⌕','T-code Register','153 planned functions and implementation status'],
 ['admin','⚙','Administration','Users, providers and deployment status']
];
const seoGroups=[
 {title:'Technical SEO',items:[
  ['page','Page SEO audit','Title, meta, canonical, headings, image and indexability checks','server'],
  ['crawl','Technical site crawler','Queue a bounded same-host crawl with issue history','server'],
  ['broken','Broken link report','Read HTTP error URLs from completed crawl jobs','server'],
  ['redirects','Redirect report','Review HTTP redirects from stored audits','server'],
  ['headers','HTTPS & security headers','Transport and header observations from saved audit','server'],
  ['robots','Robots.txt tester','Fetch rules and test approved URL access','server'],
  ['sitemap','XML sitemap inspection','Read sitemap or sitemap index','server'],
  ['duplicates','Duplicate page report','Compare titles and normalized content hashes','server']]},
 {title:'On-page & content SEO',items:[
  ['metadata','Metadata generator','Generate title and description tags','local'],
  ['headings','Heading report','Review H1–H6 from stored HTML audit','server'],
  ['images','Image ALT report','Inspect missing ALT attributes and dimensions','server'],
  ['indexability','Canonical & robots report','Review noindex and canonical signals','server'],
  ['schema','Schema inspector','JSON-LD parsing from audited pages','server'],
  ['schemaBuild','Organization schema builder','Generate editable JSON-LD','local'],
  ['wordcount','Keyword & word analysis','Frequency and word count from supplied copy','local'],
  ['snippet','Search snippet preview','Preview title, URL and description','local']]},
 {title:'Keyword, competitor & authority',items:[
  ['keywords','Page keyword extraction','Top terms from audited page text; not search volumes','server'],
  ['gsc','Search Console CSV analysis','Analyze authorized query export: clicks, impressions, CTR, position','local'],
  ['gap','Keyword gap comparison','Compare two supplied keyword lists','local'],
  ['compare','Competitor page comparison','Compare saved audits of approved websites','server'],
  ['backlink','Backlink verification','Check known referring page for exact target link','server']]},
 {title:'Performance, WordPress & Local SEO',items:[
  ['timing','Server response & HTTP 429','Read measured response duration and HTTP status','server'],
  ['monitors','Website uptime schedule','Schedule recurring HTTP and response checks','server'],
  ['monitorState','Monitoring control','Pause or resume scheduled checks','server'],
  ['lighthouse','Lighthouse report analysis','Analyze an imported open-source Lighthouse JSON report','local'],
  ['wp','WordPress SEO audit','Inspect public WordPress page using same SEO crawler','server'],
  ['localSchema','Local business schema','Generate editable business information markup','local'],
  ['utm','Campaign URL builder','Create tracked URLs for campaign attribution','local'],
  ['xmlBuild','Sitemap generator','Build XML from supplied approved URLs','local'],
  ['robotsBuild','Robots.txt generator','Create editable crawler instructions','local'],
  ['reports','SEO audit export','Historical audits and CSV export','server']]}
];
const websiteTools=[
 ['page','Website health check','Run SEO and HTTPS checks','server'],['crawl','Website crawl','Scan same-host pages and links','server'],
 ['metadata','HTML meta editor','Generate metadata','local'],['landing','Landing page builder','Generate simple editable HTML','local'],
 ['xmlBuild','XML sitemap builder','Generate sitemap','local'],['robotsBuild','Robots.txt builder','Generate rules','local'],
 ['schemaBuild','Structured data builder','Build JSON-LD','local'],['wp','WordPress page audit','Audit approved public page','server'],
 ['timing','HTTP history','Track status and response times','server'],['utm','Tracking URL builder','Create UTM URLs','local']
];
let user=null,csrf='',setup=false,current='overview',lastRows=[],lastOutput='',requestId=0;
function status(text,error=false){$('status').textContent=text;$('status').className='status'+(error?' error':'')}
async function api(route,data){
 if(REVIEW)throw Error('This operation needs the PHP/MySQL installation.');
 const response=await fetch('/api?route='+encodeURIComponent(route),{method:data===undefined?'GET':'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:data===undefined?undefined:JSON.stringify(data)});
 let result;try{result=await response.json()}catch{throw Error('Backend not available. Check the hosted deployment.')}
 if(!response.ok)throw Error(result.error||'Request failed');return result;
}
function formFields(fields){return fields.map(f=>{
 const [name,label,type,options,initial,wide]=f;
 const value=initial??'';
 let control=type==='select'?'<select name="'+name+'">'+options.map(o=>{let [v,t]=Array.isArray(o)?o:[o,o];return '<option value="'+esc(v)+'"'+(v===value?' selected':'')+'>'+esc(t)+'</option>'}).join('')+'</select>':
 type==='textarea'?'<textarea name="'+name+'" '+(options==='required'?'required':'')+'>'+esc(value)+'</textarea>':
 type==='checkbox'?'<input type="checkbox" name="'+name+'" required>':
 '<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+(options==='optional'?'':'required')+(type==='password'?' minlength="12" autocomplete="new-password"':'')+'>';
 return '<label class="field '+(wide?'wide':'')+'">'+esc(label)+control+'</label>'
}).join('')}
function header(title,description,action=''){return '<div class="heading"><div><h1>'+esc(title)+'</h1><p>'+esc(description)+'</p></div>'+action+'</div>'}
function btn(label,action,primary=false){return '<button class="'+(primary?'primary':'secondary')+'" data-action="'+esc(action)+'">'+esc(label)+'</button>'}
function tile(t){if(typeof pendingTools!=='undefined'&&pendingTools.has(t[0]))return '<button class="tool" data-tool="'+esc(t[0])+'"><strong>'+esc(t[1])+'</strong><p>'+esc(t[2])+'</p><span class="cap">Integration pending</span></button>';return '<button class="tool" data-tool="'+esc(t[0])+'"><strong>'+esc(t[1])+'</strong><p>'+esc(t[2])+'</p><span class="cap '+(t[3]==='local'?'local':'')+'">'+(t[3]==='local'?'Self-contained':'Server engine')+'</span></button>'}
function table(rows){
 if(!rows.length)return '<p class="muted">No records available.</p>';
 const keys=[...new Set(rows.flatMap(r=>Object.keys(r)))].slice(0,18);
 return '<div class="table-wrap"><table><thead><tr>'+keys.map(k=>'<th>'+esc(k.replaceAll('_',' '))+'</th>').join('')+'</tr></thead><tbody>'+rows.slice(0,300).map(row=>'<tr>'+keys.map(k=>'<td>'+esc(typeof row[k]==='object'?JSON.stringify(row[k]):row[k])+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function show(result){
 const output=$('result');if(!output)return;
 lastOutput=typeof result==='string'?result:JSON.stringify(result,null,2);
 lastRows=Array.isArray(result)?result:Array.isArray(result?.rows)?result.rows:[];
 output.innerHTML=(lastRows.length?table(lastRows):'<pre>'+esc(lastOutput)+'</pre>')+'<div class="actions">'+btn('Copy output','copy')+(lastRows.length?btn('Export CSV','csv'):'')+'</div>';
}
const download=(filename,body,type)=>{const a=document.createElement('a');const u=URL.createObjectURL(new Blob([body],{type}));a.href=u;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
function csv(rows){const keys=[...new Set(rows.flatMap(Object.keys))];const quote=v=>{let s=typeof v==='object'?JSON.stringify(v):String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};return [keys.map(quote).join(','),...rows.map(r=>keys.map(k=>quote(r[k])).join(','))].join('\r\n')}
function form(fields,label='Run',id='work-form'){return '<form id="'+id+'"><div class="formgrid">'+formFields(fields)+'</div><button type="submit" class="primary" '+(REVIEW&&id==='server-form'?'disabled':'')+'>'+esc(label)+'</button></form>'}
function bindForm(id,handler){const f=$(id);if(!f)return;f.onsubmit=async e=>{e.preventDefault();const idAtSubmit=requestId;const data=Object.fromEntries(new FormData(f));let b=f.querySelector('button[type=submit]');b.disabled=true;status('Processing…');try{const result=await handler(data);if(idAtSubmit===requestId){if(result!==undefined)show(result);status('Completed.')}}catch(err){if(idAtSubmit===requestId)status(err.message,true)}finally{b.disabled=REVIEW&&id==='server-form'}}}
function serverNote(){return REVIEW?'<div class="notes">Server operation: available after PHP/MySQL installation. This review contains no live data or simulated audit results.</div>':''}
function layout(){ $('auth').classList.add('hidden');$('shell').classList.remove('hidden');$('identity').textContent=REVIEW?'Review session':user.email+' · '+user.role;$('env').textContent=REVIEW?'REVIEW':'Connected';$('logout').hidden=REVIEW;
 $('nav').innerHTML=modules.map(m=>'<button data-nav="'+m[0]+'"><span class="symbol">'+m[1]+'</span>'+esc(m[2])+'</button>').join('');go('overview');}
function goCore(name){current=name;requestId++;status('');$('crumb').textContent=modules.find(m=>m[0]===name)?.[2]||name;document.querySelectorAll('[data-nav]').forEach(b=>b.classList.toggle('active',b.dataset.nav===name));lastRows=[];lastOutput='';
 const v=$('view');
 if(name==='overview'){v.innerHTML=header('Digital Operations','FWSTCL group marketing, search performance and lead management',btn('Refresh counts','refresh'))+'<div id="metrics" class="tiles">'+['SEO audits','CRM leads','Content drafts','Automation jobs'].map(k=>'<div class="metric"><span>'+k+'</span><strong>—</strong><small>'+ (REVIEW?'Backend not connected':'Loading records')+'</small></div>').join('')+'</div><div class="section"><div class="section-title"><h2>Workspaces</h2></div><div class="module-grid">'+modules.slice(1).map(m=>'<button class="module" data-nav="'+m[0]+'"><span class="symbol">'+m[1]+'</span><strong>'+esc(m[2])+'</strong><p>'+esc(m[3])+'</p></button>').join('')+'</div></div><section class="panel"><h2>Operations coverage</h2><div class="tiles">'+divisions.map(d=>'<div><strong>'+esc(d[1])+'</strong><p class="muted">Division workspace</p></div>').join('')+'</div></section>';if(!REVIEW)refresh();return}
 if(name==='seo'){v.innerHTML=header('SEO Centre','Self-managed SEO utilities and authorized website diagnostics','<input class="tool-search" id="search" placeholder="Search tools…" aria-label="Search tools">')+seoGroups.map(g=>'<section class="section tool-group"><div class="section-title"><h2>'+esc(g.title)+'</h2><small>'+g.items.length+' tools</small></div><div class="module-grid">'+g.items.map(tile).join('')+'</div></section>').join('');$('search').oninput=e=>{const q=e.target.value.toLowerCase();document.querySelectorAll('.tool').forEach(t=>t.hidden=!t.textContent.toLowerCase().includes(q));document.querySelectorAll('.tool-group').forEach(g=>g.hidden=!g.querySelector('.tool:not([hidden])'))};return}
 if(name==='website'){v.innerHTML=header('Website Studio','Website checks and editable web assets. No changes are sent to a live website.')+'<div class="module-grid">'+websiteTools.map(tile).join('')+'</div>';return}
 if(name==='leads'){v.innerHTML=header('Lead Intelligence','Scheduled organization sources and division-wise CRM')+'<div class="module-grid">'+[
 ['sources','Lead source register','Schedule authorized organization feeds','server'],['sourceState','Source control','Pause or reactivate scheduled source','server'],['leadCreate','Register prospect','Record a sourced business lead','server'],['leadStage','Lead assignment & stage','Assign owner and update conversion stage','server'],['leadList','CRM register','View and export actual organization records','server'],['jobList','Automation status','Review queued crawl jobs and results','server']].map(tile).join('')+'</div>'+serverNote();return}
 if(name==='content'){v.innerHTML=header('Content Studio','Generate drafts using configured models or work from an editable outline.')+'<div class="module-grid">'+[['writer','Content writer','Blog, social, email, landing page, ads and proposals','server'],['outline','Content outline','Local writing outline without external model','local'],['contentList','Draft register','Saved drafts and review statuses','server'],['contentApproval','Draft approval','Edit and approve stored drafts','server']].map(tile).join('')+'</div>';return}
 if(name==='marketing'){v.innerHTML=header('Marketing Hub','Campaign planning, approvals, tracking and team coordination')+'<div class="module-grid">'+[['campaign','Campaign calendar','Create campaign with date, channel and budget','server'],['campaignList','Campaign register','Review and export planned campaigns','server'],['campaignStatus','Campaign approval','Update approval and completion status','server'],['utm','UTM builder','Create tracking URLs','local'],['roi','Campaign ROI calculator','Calculate CPL, conversion and return','local'],['writer','Marketing content','Draft posts, emails and ads','server'],['task','Assign work','Create an employee task','server'],['taskList','Team task register','Review open/completed work','server'],['taskState','Update task','Set completion state','server']].map(tile).join('')+'</div>';return}
 if(name==='reports'){v.innerHTML=header('Reports & MIS','Actual records, CSV exports and historical results')+'<div class="module-grid">'+[['auditList','SEO audit register','Stored website diagnostic results','server'],['jobList','Crawl jobs & errors','Worker status and results','server'],['leadList','Lead MIS','Organization prospect register','server'],['campaignList','Marketing MIS','Campaign calendar and status','server'],['taskList','Employee task register','Work assignment tracking','server'],['gsc','Search Console export analysis','Local analysis of authorized query CSV','local']].map(tile).join('')+'</div>';return}
 if(name==='admin'){v.innerHTML=header('Administration','User provisioning, permitted hosts and provider status')+'<div class="module-grid">'+[['providers','Provider configuration','Inspect configured free/paid providers and hosts','server'],['userCreate','Create user','Assign administrator, manager, SEO, sales or reviewer','server'],['userList','User register','Review user roles','server'],['sources','Lead sources','Register an approved recurring lead feed','server']].map(tile).join('')+'</div>'+serverNote();return}
}
async function refresh(){let id=requestId;try{let d=await api('dashboard');if(id!==requestId)return;$('env').textContent=d.environment;$('metrics').innerHTML=[['SEO audits','audits'],['CRM leads','leads'],['Content drafts','content_items'],['Automation jobs','jobs']].map(([l,k])=>'<div class="metric"><span>'+l+'</span><strong>'+esc(d.counts[k])+'</strong><small>Database records</small></div>').join('')}catch(e){if(id===requestId)status(e.message,true)}}
const urlField=['url','Approved HTTPS URL','url',null,'https://fwstc.in/'];
const rowField=['id','Record ID','number'];
const divField=['division','Division','select',divisions];
const langField=['language','Language','select',['English','Hindi']];
const definition={};
function define(ids,cfg){for(const id of ids)definition[id]=cfg}
define(['page','wp'],{title:'Live website audit',desc:'Audit public HTML using the configured crawler. Domain approval required.',fields:[urlField],route:'audit'});
define(['crawl'],{title:'Technical site crawler',desc:'Run a bounded same-origin crawl if robots permissions allow. Otherwise use a single page audit.',fields:[urlField],route:'queue',modify:d=>({...d,type:'crawl'}),label:'Run bounded crawl'});
define(['robots'],{title:'Robots.txt tester',fields:[urlField],route:'robots'});
define(['sitemap'],{title:'Sitemap inspection',fields:[['url','Sitemap XML URL','url',null,'https://fwstc.in/sitemap.xml']],route:'sitemap'});
define(['backlink'],{title:'Backlink verification',desc:'Checks a known, approved referring URL; no global backlink database.',fields:[['source','Approved referring page','url'],['target','Target page URL','url']],route:'backlink'});
define(['auditList','reports'],{title:'SEO audit register',get:'audits',transform:d=>({rows:d.rows.map(r=>({id:r.id,url:r.url,score:r.score,created_at:r.created_at,status:r.details?.status,title:r.details?.title}))})});
for(const [id,title,key] of [['redirects','Redirect report','redirect'],['headers','HTTPS and security headers','security_headers'],['headings','Heading report','headings'],['images','Image ALT report','images'],['indexability','Canonical and robots report','canonical'],['schema','Schema inspector','schema'],['keywords','Page keyword extraction','keywords'],['timing','Response time and HTTP status','response_ms']]){
 define([id],{title,get:'audits',transform:d=>({rows:d.rows.map(r=>({url:r.url,date:r.created_at,http:r.details?.status,[key]:r.details?.[key],...(id==='indexability'?{robots:r.details?.meta?.robots,index_header:r.details?.index_header}:{}),...(id==='images'?{missing_alt:r.details?.missing_alt}:{}),...(id==='timing'?{bytes:r.details?.bytes}:{} )}))})})
}
define(['broken','duplicates'],{title:'Completed crawl findings',get:'jobs',transform:d=>({rows:d.rows.filter(j=>j.type==='crawl'&&j.status==='done').map(j=>{let r=JSON.parse(j.result_json||'{}');return {id:j.id,completed:j.updated_at,findings:r.broken,duplicate_titles:r.duplicate_titles,duplicate_content:r.duplicate_content,errors:r.errors}})})});
define(['monitors'],{title:'Website monitoring schedule',desc:'Schedule recurring approved URL checks; 429 triggers a longer retry interval.',fields:[urlField,['interval','Interval in minutes (minimum 30)','number',null,60]],route:'monitors',get:'monitors'});
define(['monitorState'],{title:'Monitoring control',fields:[rowField,['state','State','select',['active','paused']]],route:'monitor-state',modify:d=>({id:d.id,active:d.state==='active'}),get:'monitors'});
define(['jobList'],{title:'Automation job status',get:'jobs'});
define(['compare'],{title:'Competitor and owned page comparison',get:'audits',transform:d=>({rows:d.rows.map(r=>({url:r.url,title:r.details?.title,description:r.details?.description,score:r.score,response_ms:r.details?.response_ms,word_count:r.details?.word_count,date:r.created_at}))})});
define(['sources'],{title:'Lead source schedule',desc:'Add an approved JSON/CSV feed or organization directory. Directory mode uses an administrator-supplied XPath that selects organization anchor links. IT must permit its hostname in config.php. Only organization names, websites and state are imported; these are prospects, not confirmed enquiries.',fields:[['name','Source name','text'],urlField,['format','Format','select',['json','csv','directory']],['selector','Directory organization anchor XPath (only for directory)','text','optional'],divField,['interval','Repeat interval (minutes, ≥30)','number',null,60],['authorized','I confirm permission to poll this source and use its business records','checkbox',null,null,true]],route:'sources',modify:d=>({...d,authorized:d.authorized==='on'}),get:'sources'});
define(['sourceState'],{title:'Source control',fields:[rowField,['state','State','select',['active','paused']]],route:'source-state',modify:d=>({id:d.id,active:d.state==='active'}),get:'sources'});
define(['leadCreate'],{title:'New prospect',fields:[divField,['company','Organization','text'],['website','Website','url','optional'],['source','Source / evidence','text'],['notes','Business notes','textarea',null,'',true]],route:'leads'});
define(['leadList'],{title:'CRM register',get:'leads'});
define(['leadStage'],{title:'Lead assignment',fields:[rowField,['stage','Stage','select',['new','qualified','followup','proposal','won','lost']],['owner','Assigned employee email','email','optional']],route:'lead-stage',get:'leads'});
define(['writer'],{title:'Content writer',desc:'Hybrid tries the configured free provider first, then the configured paid provider. Paid calls may incur costs. Offline mode produces an editable outline.',fields:[['topic','Topic','text'],['kind','Content format','select',['blog','social','email','landing','ad','proposal']],langField,['mode','Provider','select',[['template','Editable template']]]],route:'content'});
define(['contentList'],{title:'Content register',get:'content'});
define(['contentApproval'],{title:'Content approval',fields:[rowField,['status','Status','select',['draft','review','approved']],['body','Edited content','textarea','required','',true]],route:'content-status',get:'content'});
define(['campaign'],{title:'Campaign calendar',fields:[divField,['title','Campaign name','text'],['channel','Channel','select',['Social','Search','Email','Website','Events']],['due_date','Scheduled date','date'],['owner','Owner','email'],['budget','Budget (INR)','number',null,0]],route:'campaigns'});
define(['campaignList'],{title:'Campaign register',get:'campaigns'});
define(['campaignStatus'],{title:'Campaign approval',fields:[rowField,['status','Status','select',['draft','review','approved','completed']]],route:'campaign-status',get:'campaigns'});
define(['task'],{title:'Assign employee task',fields:[['title','Task','text'],['owner','Employee email','email'],['due_date','Due date','date']],route:'tasks'});
define(['taskList'],{title:'Employee task register',get:'tasks'});
define(['taskState'],{title:'Task completion',fields:[rowField,['state','Task status','select',['open','done']]],route:'task-status',modify:d=>({id:d.id,done:d.state==='done'}),get:'tasks'});
define(['providers'],{title:'Provider configuration',desc:'Hosted secrets are managed outside source. No secrets are sent to the browser.',get:'providers'});
define(['userList'],{title:'User register',get:'users'});
define(['userCreate'],{title:'Create / update employee access',fields:[['email','Email','email'],['role','Role','select',['seo','sales','manager','reviewer','admin']],['active','Access','select',['active','inactive']]],route:'users'});
const local=(id,title,fields,run,desc='')=>define([id],{title,fields,run,desc});
const textField=(name,label,initial='')=>[name,label,'textarea','required',initial,true];
function validUrl(value){const u=new URL(value);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw Error('Use a public HTTP(S) URL.');return u}
const markup=s=>esc(s);
local('metadata','Metadata generator',[['title','Page title','text'],textField('description','Meta description'),['url','Canonical URL','url']],d=>'<title>'+markup(d.title)+'</title>\n<meta name="description" content="'+markup(d.description)+'">\n<link rel="canonical" href="'+markup(validUrl(d.url).href)+'">\n<!-- Review: title '+d.title.length+' characters; description '+d.description.length+' characters. -->');
local('snippet','Search snippet preview',[['title','Search title','text'],['url','URL','url'],textField('description','Description')],d=>({title:d.title,url:validUrl(d.url).href,description:d.description,title_characters:d.title.length,description_characters:d.description.length,note:'Search engines may rewrite snippets.'}));
function schema(d,type){const o={'@context':'https://schema.org','@type':type,name:d.name,url:validUrl(d.url).href};if(d.city)o.address={'@type':'PostalAddress',addressLocality:d.city,addressRegion:d.state,addressCountry:'IN'};return JSON.stringify(o,null,2)}
local('schemaBuild','Organization JSON-LD',[['name','Organization','text',null,'Fly Wings Group'],['url','Website URL','url',null,'https://fwstc.in/']],d=>schema(d,'Organization'));
local('localSchema','Local business JSON-LD',[['name','Business name','text'],['url','Business URL','url'],['city','City','text'],['state','State','text']],d=>schema(d,'LocalBusiness'));
local('wordcount','Keyword & word analysis',[textField('copy','Paste page content')],d=>{const tokens=d.copy.toLowerCase().match(/[\p{L}\p{N}-]+/gu)||[];const stop=new Set(['the','and','for','this','that','with','you','your','from','our','are','was','not','has','have','will']);const freq=Object.create(null);for(const t of tokens)if(t.length>2&&!stop.has(t))freq[t]=(freq[t]||0)+1;return {rows:Object.entries(freq).sort((a,b)=>b[1]-a[1]).slice(0,50).map(([term,count])=>({term,count,share_percent:(count/Math.max(tokens.length,1)*100).toFixed(2),total_words:tokens.length}))}});
local('gap','Keyword gap comparison',[textField('own','Owned-site keyword list (one per line)'),textField('competitor','Competitor or target keyword list (one per line)')],d=>{const split=s=>new Set(s.split(/\r?\n/).map(x=>x.trim().toLowerCase()).filter(Boolean));const own=split(d.own),other=split(d.competitor);return {rows:[...new Set([...own,...other])].sort().map(keyword=>({keyword,owned:own.has(keyword),comparison:other.has(keyword),opportunity:!own.has(keyword)&&other.has(keyword)}))}});
local('xmlBuild','XML sitemap builder',[textField('urls','One complete website URL per line','https://fwstc.in/')],d=>{const urls=[...new Set(d.urls.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(x=>validUrl(x).href))];if(urls.length>5000)throw Error('Maximum 5,000 URLs per run.');return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(x=>'  <url><loc>'+markup(x)+'</loc></url>').join('\n')+'\n</urlset>'});
local('robotsBuild','Robots.txt generator',[textField('disallow','Disallow paths, one per line','/wp-admin/'),['sitemap','Sitemap URL','url']],d=>{let lines=d.disallow.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(lines.some(x=>!x.startsWith('/')))throw Error('Disallow paths must begin with /.');return 'User-agent: *\n'+lines.map(x=>'Disallow: '+x).join('\n')+'\nSitemap: '+validUrl(d.sitemap).href});
local('utm','Campaign tracking URL',[['url','Destination URL','url'],['source','UTM source','text'],['medium','UTM medium','text'],['campaign','UTM campaign','text'],['content','UTM content (optional)','text','optional']],d=>{const u=validUrl(d.url);for(const k of ['source','medium','campaign','content'])if(d[k])u.searchParams.set('utm_'+k,d[k]);return u.href});
local('landing','Landing page builder',[['headline','Headline','text'],textField('copy','Page message'),['url','Enquiry page URL','url'],['cta','Button label','text',null,'Enquire now']],d=>'<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+markup(d.headline)+'</title></head>\n<body><main><h1>'+markup(d.headline)+'</h1><p>'+markup(d.copy)+'</p><a href="'+markup(validUrl(d.url).href)+'">'+markup(d.cta)+'</a></main></body></html>','Download or copy editable source; no direct publishing.');
local('roi','Campaign ROI calculator',[['spend','Campaign cost (INR)','number',null,10000],['leads','Leads','number',null,100],['conversions','Conversions','number',null,10],['revenue','Attributed revenue (INR)','number',null,25000]],d=>{const [cost,leads,conversions,revenue]=['spend','leads','conversions','revenue'].map(k=>Number(d[k]));if([cost,leads,conversions,revenue].some(v=>!Number.isFinite(v)||v<0)||conversions>leads)throw Error('Enter non-negative figures with conversions ≤ leads.');return {cost_inr:cost,cost_per_lead:leads?+(cost/leads).toFixed(2):null,conversion_percent:leads?+(100*conversions/leads).toFixed(2):null,revenue_inr:revenue,roas:cost?+(revenue/cost).toFixed(2):null,revenue_based_return_percent:cost?+(100*(revenue-cost)/cost).toFixed(2):null,note:'Revenue-based return excludes other costs.'}});
local('outline','Content outline',[['topic','Topic','text'],['audience','Audience','text']],d=>'# '+d.topic+'\nAudience: '+d.audience+'\n\n1. Customer requirement\n2. Relevant verified facts\n3. Available FWSTCL services\n4. Benefits and practical considerations\n5. Approved next step\n\n[Complete with reviewed information.]');
function parseCsv(input){
 let rows=[],row=[],cell='',quoted=false;
 for(let i=0;i<input.length;i++){
  const c=input[i];if(c==='"'){if(quoted&&input[i+1]==='"'){cell+='"';i++}else quoted=!quoted}
  else if(c===','&&!quoted){row.push(cell);cell=''}
  else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&input[i+1]==='\n')i++;row.push(cell);if(row.some(Boolean))rows.push(row);row=[];cell=''}
  else cell+=c;
 }
 if(quoted)throw Error('CSV contains an unclosed quote.');row.push(cell);if(row.some(Boolean))rows.push(row);return rows;
}
local('gsc','Search Console CSV analysis',[textField('csv','Paste authorized Search Console Queries CSV')],d=>{
 const rows=parseCsv(d.csv),header=(rows.shift()||[]).map(s=>s.trim().replace(/^\uFEFF/,'').toLowerCase());
 const idx=names=>header.findIndex(x=>names.includes(x));const q=idx(['top queries','queries','query']),c=idx(['clicks']),i=idx(['impressions']),p=idx(['position']);
 if([q,c,i,p].some(k=>k<0))throw Error('Required columns: Top queries (or Query), Clicks, Impressions, Position.');
 const num=v=>Number(String(v??'').replaceAll(',',''));
 const result=rows.map(r=>({query:r[q],clicks:num(r[c]),impressions:num(r[i]),position:num(r[p])})).filter(r=>r.query&&[r.clicks,r.impressions,r.position].every(Number.isFinite));
 return {rows:result.map(r=>({...r,ctr_percent:r.impressions?+(r.clicks/r.impressions*100).toFixed(2):0})).sort((a,b)=>b.impressions-a.impressions)}
},'Works with a CSV export from a property you control. No external keyword-volume estimate.');
local('lighthouse','Lighthouse report analysis',[textField('json','Paste Lighthouse JSON report')],d=>{
 const r=JSON.parse(d.json);if(!r.audits||!r.categories)throw Error('Expected Lighthouse JSON.');
 const rows=['largest-contentful-paint','cumulative-layout-shift','total-blocking-time','first-contentful-paint','speed-index','interactive'].filter(k=>r.audits[k]).map(key=>({metric:r.audits[key].title||key,value:r.audits[key].displayValue??r.audits[key].numericValue,score:r.audits[key].score,kind:'Lab observation'}));
 for(const k of ['performance','accessibility','best-practices','seo'])if(r.categories[k])rows.push({metric:k,value:r.categories[k].score===null?'Unavailable':Math.round(r.categories[k].score*100),kind:'Lighthouse category score'});
 return {rows};
},'Import a report generated by Lighthouse. Lab results are not field Core Web Vitals and do not measure field INP.');
const pendingTools = new Set(['monitors','monitorState','sources','sourceState','liveSearch','liveSpeed','searchSchedules','searchScheduleState','searchEvidence','searchConvert']);
function openTool(id){
 if(pendingTools.has(id)){requestId++;$('view').innerHTML=header(definition[id]?.title||id,'Integration pending',btn('Back to workspace','back'))+'<section class="panel"><p>Requires a configured provider, authorized source or background scheduler. No simulated results are produced.</p></section>';return;}
 if(['imageEditor','videoFrame','designHTML'].includes(id))return mediaWorkspace(id);
 const config=definition[id];if(!config)return;
 requestId++;status('');lastRows=[];lastOutput='';
 $('crumb').textContent=(modules.find(m=>m[0]===current)?.[2]||'')+' / '+config.title;
 const isServer=!config.run;
 $('view').innerHTML=header(config.title,config.desc||'Review results and export records.',btn('Back to workspace','back'))+(isServer?serverNote():'')+'<section class="panel">'+
 (config.fields?form(config.fields,config.label||(config.run?'Generate':'Submit'),isServer?'server-form':'work-form'):'')+
 (config.get?'<div class="actions"><button class="secondary" id="fetch-records" '+(REVIEW?'disabled':'')+'>Load records</button></div>':'')+
 '<div id="result" class="result"><p class="muted">'+(isServer&&REVIEW?'Connect the backend to run this tool.':'Results will appear here.')+'</p></div></section>';
 if(config.run)bindForm('work-form',d=>config.run(d));
 if(config.route)bindForm('server-form',d=>api(config.route,config.modify?config.modify(d):d));
 if(config.get)$('fetch-records').onclick=async()=>{const id=requestId;status('Loading records…');try{const result=await api(config.get);if(id===requestId){show(config.transform?config.transform(result):result);status('Records loaded.')}}catch(e){if(id===requestId)status(e.message,true)}};
}
document.addEventListener('click',async e=>{
 const el=e.target.closest('button');if(!el)return;
 if(el.dataset.nav)go(el.dataset.nav);
 else if(el.dataset.catalog)catalogDetail(el.dataset.catalog);
 else if(el.dataset.tool)openTool(el.dataset.tool);
 else if(el.dataset.action){switch(el.dataset.action){
 case 'back':go(current);break;
 case 'refresh':if(REVIEW)status('Connect PHP/MySQL to view current counts.');else refresh();break;
 case 'copy':try{await navigator.clipboard.writeText(lastOutput);status('Output copied.')}catch{download('FWSTCL_output.txt',lastOutput,'text/plain');status('Clipboard unavailable. Output saved as text.')}break;
 case 'csv':download('FWSTCL_report.csv',csv(lastRows),'text/csv;charset=utf-8');status('CSV export prepared.');break;
 }}
});
$('logout').onclick=()=>{window.top.location.href='/signout-with-chatgpt?return_to=%2F'};
async function init(){
 try{const r=await api('me');user=r.user;layout()}
 catch(e){$('auth-status').textContent=e.message;$('auth-status').classList.add('error')}
}
