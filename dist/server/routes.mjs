import { Records } from "./repository.mjs";
import { manageUsers } from "./auth.mjs";
import { approvedHosts, divisions, required, choice, number, publicUrl, recordId, email, date } from "./validation.mjs";
import { fetchApproved, inspect } from "./seo.mjs";

const categories=["audits","jobs","leads","content","campaigns","tasks","market-score","activity-log","monitors","sources","search-schedules","search-evidence"];
const permitted = {
    seo:["audits","jobs","audit","queue","robots","sitemap","backlink","growth-speed","content","content-status","tasks","task-status","monitors"],
    sales:["leads","lead-stage","growth-import","market-score","growth-search","search-evidence","search-to-prospect","tasks","task-status"],
    reviewer:["audits","content","campaigns","tasks","market-score","leads"],
};
const roles = ["superadmin","admin","manager"];
const json = (x,status=200) => Response.json(x,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
const div = d => choice(d.division, divisions,"division");

function readCsv(input) {
    const result=[]; let row=[],cell="",quoted=false;
    for(let i=0;i<input.length;i++){
        const ch=input[i];
        if(ch==='"'){if(quoted&&input[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}
        else if(!quoted&&ch===','){row.push(cell);cell="";}
        else if(!quoted&&(ch==='\n'||ch==='\r')){if(ch==='\r'&&input[i+1]==='\n')i++;row.push(cell);if(row.some(Boolean))result.push(row);row=[];cell="";}
        else cell+=ch;
    }
    if(quoted)throw Error("Unclosed CSV quote.");
    row.push(cell);if(row.some(Boolean))result.push(row);
    const headers=result.shift()?.map(x=>x.trim().toLowerCase())??[];
    if(!["company","website","source"].every(x=>headers.includes(x)))throw Error("CSV requires company, website, source.");
    if(result.length>100)throw Error("Import at most 100 rows per batch.");
    return result.map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]??""])));
}
function leadData(d) {
    return {division:div(d),company:required(d.company,"Company",255),website:d.website?publicUrl(d.website).href:"",source:required(d.source,"Source/evidence",500),notes:String(d.notes??"").slice(0,2000),city:String(d.city??"").slice(0,120),state:String(d.state??"").slice(0,120),stage:"new",owner:"",permission:"unknown"};
}
async function addLead(records,d) {
    const lead=leadData(d);
    const existing=(await records.list("leads",2000)).find(x=>x.division===lead.division&&x.company.toLowerCase()===lead.company.toLowerCase()&&x.website===lead.website);
    if(existing)return { ...existing, duplicate:true };
    return records.insert("leads",lead);
}
async function audit(records,url){
    const details=inspect(await fetchApproved(url));
    return records.insert("audits",{url:details.url,score:details.score,details});
}
export async function routeApi(request, env, user) {
    const route=new URL(request.url).searchParams.get("route");
    const method=request.method;
    if(!user)return json({error:"Approved account required."},403);
    if(!["GET","POST"].includes(method))return json({error:"Method not allowed."},405);
    if(method==="POST"&&request.headers.get("Origin")!==new URL(request.url).origin)return json({error:"Cross-origin request refused."},403);
    if(route==="me")return json({user:{email:user.email,role:user.role},csrf:""});
    if(!roles.includes(user.role)&&!(permitted[user.role]??[]).includes(route)&&route!=="dashboard")return json({error:"Your role does not permit this transaction."},403);
    if(user.role==="reviewer"&&method==="POST")return json({error:"Reviewer role is read-only."},403);
    const records=new Records(env.DB,user.workspace);
    try{
        const data=method==="POST"?await request.json():{};
        if(route==="users"){
            const result=await manageUsers(env.DB,user,method,data);
            if(method==="POST")await records.log("user-access",result.email+" "+result.role+" "+result.active);
            return json(result);
        }
        if(route==="dashboard"){
            const counts={};
            for(const [key,category] of Object.entries({audits:"audits",leads:"leads",content_items:"content",jobs:"jobs"}))counts[key]=await records.count(category);
            return json({environment:"LIVE QAS",counts});
        }
        if(route==="providers")return json({environment:"LIVE QAS",approved_hosts:approvedHosts,search_api:!!env.BRAVE_SEARCH_API_KEY,lab_api:!!env.PAGESPEED_API_KEY,content_provider:false,automation:"Not connected",access:"Private hosted identity + FWSTCL roles"});
        if(method==="GET"&&categories.includes(route))return json({rows:await records.list(route)});
        if(method!=="POST")return json({error:"Unknown transaction."},404);
        let result;
        switch(route){
            case "audit": result=await audit(records,data.url);break;
            case "robots": {
                const url=publicUrl(data.url,true);const page=await fetchApproved(new URL("/robots.txt",url).href);
                result={url:page.url,status:page.status,robots:page.body.slice(0,16000),note:"Raw rules. No automatic crawl permission determination."};break;
            }
            case "sitemap": {
                const page=await fetchApproved(data.url);result={status:page.status,url:page.url,rows:[...page.body.matchAll(/<loc>([^<]+)<\/loc>/gi)].slice(0,300).map(m=>({url:m[1]}))};break;
            }
            case "backlink": {
                const target=publicUrl(data.target).href;const page=await fetchApproved(data.source);
                const links=[...page.body.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map(m=>{try{return new URL(m[1],page.url).href;}catch{return "";}});
                result={source:page.url,target,status:page.status,found:links.includes(target)};break;
            }
            case "queue": {
                const root=publicUrl(data.url,true);
                const robots=await fetchApproved(new URL("/robots.txt",root).href);
                if(robots.status!==404 || robots.body.trim()) throw Error("Automatic crawl unavailable pending robots permission review. Use single URL audit.");
                const page=await fetchApproved(root.href);
                const urls=[...new Set([root.href,...[...page.body.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map(m=>{try{const u=new URL(m[1],root);u.hash="";return u.origin===root.origin&&u!==root?u.href:"";}catch{return "";}}).filter(Boolean)])].slice(0,4);
                const items=[];for(const url of urls){try{items.push(await audit(records,url));}catch(e){items.push({url,error:e.message});}}
                result=await records.insert("jobs",{type:"crawl",status:"done",attempts:1,result_json:JSON.stringify({pages:items.map(x=>({url:x.url,status:x.details?.status,error:x.error})),broken:items.filter(x=>x.details?.status>=400).map(x=>x.url),errors:items.filter(x=>x.error),note:"Maximum four same-origin URLs; no automatic scheduling."})});break;
            }
            case "leads":result=await addLead(records,data);break;
            case "lead-stage":result=await records.update("leads",recordId(data.id),{stage:choice(data.stage,["new","qualified","followup","proposal","won","lost"],"stage"),owner:data.owner?email(data.owner):""});break;
            case "growth-import":{
                if(!data.authorized)throw Error("Source authorization required.");
                const rows=readCsv(required(data.csv,"CSV",100000)).map(r=>leadData({...r,division:data.division}));
                const imported=[];for(const row of rows)imported.push(await addLead(records,row));
                result={rows:imported};break;
            }
            case "market-score":{
                const fields=["demand","advantage","accounts","intent","affordability"];
                const weights=[.3,.2,.25,.15,.1];
                const values=fields.map(k=>number(data[k],k));
                result=await records.insert("market-score",{division:div(data),city:required(data.city,"City",120),state:required(data.state,"State",120),evidence:required(data.evidence,"Evidence"),...Object.fromEntries(fields.map((k,i)=>[k,values[i]])),score:Math.round(values.reduce((sum,v,i)=>sum+v*weights[i],0)*100)/100});break;
            }
            case "content":{
                if(data.mode!=="template")throw Error("Language model provider not configured. Choose Editable template.");
                const topic=required(data.topic,"Topic",200);const kind=choice(data.kind,["blog","social","email","landing","ad","proposal"],"format");
                const body=data.language==="Hindi"?topic+"\n\nउद्देश्य: [उद्देश्य लिखें]\nमुख्य जानकारी: [सत्यापित विवरण]\nसंपर्क: [अधिकृत संपर्क]":topic+"\n\nObjective: [Define the objective]\nAudience: [Specify audience]\nKey information: [Add verified facts]\nCall to action: [Approved next step]";
                result=await records.insert("content",{title:topic,kind,body,provider:"Editable template",status:"draft"});break;
            }
            case "content-status":result=await records.update("content",recordId(data.id),{status:choice(data.status,["draft","review","approved"],"status"),body:required(data.body,"Content",50000)});break;
            case "campaigns":result=await records.insert("campaigns",{division:div(data),title:required(data.title,"Campaign",200),channel:choice(data.channel,["Social","Search","Email","Website","Events"],"channel"),due_date:date(data.due_date),owner:email(data.owner),budget:number(data.budget,"Budget",0,1e9),status:"draft"});break;
            case "campaign-status":result=await records.update("campaigns",recordId(data.id),{status:choice(data.status,["draft","review","approved","completed"],"status")});break;
            case "tasks":result=await records.insert("tasks",{title:required(data.title,"Task",200),owner:email(data.owner),due_date:date(data.due_date),status:"open"});break;
            case "task-status":result=await records.update("tasks",recordId(data.id),{status:data.done?"done":"open"});break;
            default:return json({error:"This integration requires separate configuration or implementation. No live result generated."},501);
        }
        await records.log(route,user.email);
        return json(result);
    }catch(error){return json({error:error.message||"Transaction failed."},400);}
}
