import { readdir, readFile, writeFile, mkdir, cp } from "node:fs/promises";
import { resolve, extname, relative } from "node:path";
const root=resolve("public"), assets={};
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".webp":"image/webp"};
async function collect(dir){
    for(const item of await readdir(dir,{withFileTypes:true})){
        const file=resolve(dir,item.name);
        if(item.isDirectory())await collect(file);
        else assets["/"+relative(root,file)]={type:types[extname(file)]??"application/octet-stream",data:(await readFile(file)).toString("base64")};
    }
}
await collect(root);
await mkdir("dist/server",{recursive:true});
await cp("drizzle","dist/drizzle",{recursive:true});
for(const name of ["auth","repository","validation","seo","routes","worker"])await cp("src/"+name+".mjs","dist/server/"+(name==="worker"?"index.js":name+".mjs"));
await writeFile("dist/server/assets.mjs","export const assets = "+JSON.stringify(assets)+";\n");
await cp(".openai/hosting.json","dist/hosting.json");
