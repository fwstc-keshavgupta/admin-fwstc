import { authorize } from "./auth.mjs";
import { routeApi } from "./routes.mjs";
import { assets } from "./assets.mjs";

export default {
    async fetch(request, env) {
        try {
            const path=new URL(request.url).pathname;
            if(path==="/api"){
                const user=await authorize(request,env.DB);
                return routeApi(request,env,user);
            }
            const file=assets[path==="/"?"/index.html":path];
            if(!file)return new Response("Not found",{status:404});
            const bytes=Uint8Array.from(atob(file.data),c=>c.charCodeAt(0));
            return new Response(bytes,{headers:{"Content-Type":file.type,"X-Content-Type-Options":"nosniff","Referrer-Policy":"same-origin","Cache-Control":"no-store"}});
        } catch(error){
            console.error(error);
            return Response.json({error:"Service unavailable. Contact IT."},{status:500});
        }
    }
};
