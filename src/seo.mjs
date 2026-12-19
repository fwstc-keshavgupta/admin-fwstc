import { publicUrl } from "./validation.mjs";

const strip = (value = "") => value.replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
const attr = (tag, key) => tag.match(new RegExp("\\b"+key+"\\s*=\\s*[\"']([^\"']*)[\"']","i"))?.[1] ?? "";

export async function fetchApproved(value) {
    const url = publicUrl(value, true);
    const start = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
        const response = await fetch(url, {redirect:"manual", signal:controller.signal, headers:{"User-Agent":"FWSTCL-ONE-Website-Audit/3.0",Accept:"text/html,application/xml,text/plain"}});
        const chunks = [];
        let bytes = 0;
        let truncated = false;
        if (response.body) {
            const reader = response.body.getReader();
            while (true) {
                const {done,value} = await reader.read();
                if(done)break;
                bytes += value.length;
                if(bytes>512000){truncated=true;await reader.cancel();break;}
                chunks.push(value);
            }
        }
        const decoder = new TextDecoder();
        const body = chunks.map(c=>decoder.decode(c,{stream:true})).join("") + decoder.decode();
        return {url:url.href,status:response.status,redirect:response.headers.get("location"),response_ms:Date.now()-start,bytes,truncated,body,headers:Object.fromEntries(response.headers)};
    } finally { clearTimeout(timer); }
}
export function inspect(page) {
    const html=page.body;
    const title=strip(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]);
    const metas=html.match(/<meta\b[^>]*>/gi)??[];
    const meta=Object.fromEntries(metas.map(t=>[attr(t,"name").toLowerCase(),attr(t,"content")]).filter(([k])=>k));
    const canonical=(html.match(/<link\b[^>]*>/gi)??[]).filter(t=>attr(t,"rel")==="canonical").map(t=>attr(t,"href"))[0]??"";
    const headings=[...html.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map(m=>({level:Number(m[1]),text:strip(m[2])})).slice(0,100);
    const images=(html.match(/<img\b[^>]*>/gi)??[]).slice(0,200).map(t=>({src:attr(t,"src"),alt:attr(t,"alt")}));
    const visible=strip(html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi," "));
    const words=visible.toLowerCase().match(/\b[a-z]{4,}\b/g)??[];
    const frequencies={};for(const word of words)frequencies[word]=(frequencies[word]??0)+1;
    const keywords=Object.entries(frequencies).sort((a,b)=>b[1]-a[1]).slice(0,20).map(([term,count])=>({term,count}));
    const schema=[...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].slice(0,20).map(m=>{try{return JSON.parse(m[1]);}catch{return {error:"Invalid JSON-LD"};}});
    const missing_alt=images.filter(i=>!i.alt).length;
    const checks=[page.status===200,!!title,!!meta.description,!!canonical,headings.some(h=>h.level===1),missing_alt===0];
    const score=page.status===200?Math.round(checks.filter(Boolean).length/checks.length*100):0;
    return {url:page.url,status:page.status,redirect:page.redirect,response_ms:page.response_ms,bytes:page.bytes,truncated:page.truncated,title,description:meta.description??"",canonical,meta,headings,images,missing_alt,word_count:visible.split(/\s+/).filter(Boolean).length,keywords,schema,index_header:page.headers["x-robots-tag"]??"",security_headers:Object.fromEntries(["strict-transport-security","content-security-policy","x-content-type-options","x-frame-options"].map(k=>[k,page.headers[k]??"Absent"])),score,note:"Raw HTML inspection; not a browser-rendered audit. Score is a local checklist, not a search engine ranking."};
}
