import { test } from "node:test";
import assert from "node:assert/strict";
import { inspect } from "../src/seo.mjs";
import { publicUrl, number, email } from "../src/validation.mjs";
import { Records } from "../src/repository.mjs";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { authorize, manageUsers } from "../src/auth.mjs";

function database(){
 const sqlite=new DatabaseSync(":memory:");
 for(const f of ["0000_records","0001_record_index","0002_members","0003_workspace"])sqlite.exec(readFileSync(new URL("../drizzle/"+f+".sql",import.meta.url),"utf8"));
 return {prepare(sql){const stmt=sqlite.prepare(sql);const bound=(...args)=>({first:async()=>stmt.get(...args),all:async()=>({results:stmt.all(...args)}),run:async()=>stmt.run(...args)});return {...bound(),bind:bound};}};
}
test("approved target validation and numeric bounds",()=>{
 assert.equal(publicUrl("https://fwstc.in/",true).hostname,"fwstc.in");
 assert.throws(()=>publicUrl("https://127.0.0.1",true));
 assert.throws(()=>number("", "demand"));assert.throws(()=>email("broken"));
});
test("SEO fixture detects title, missing ALT and 429",()=>{
 const p={url:"https://fwstc.in/",body:'<title>FWSTCL</title><h1>Training</h1><img src="a.png">',headers:{},status:200};
 assert.equal(inspect(p).title,"FWSTCL"); assert.equal(inspect(p).missing_alt,1);
 assert.equal(inspect({...p,status:429}).score,0);
});
test("records persistent and scoped to account",async()=>{
 const db=database(),a=new Records(db,"one"),b=new Records(db,"two");
 const row=await a.insert("leads",{company:"Fixture"});
 assert.equal((await a.get("leads",row.id)).company,"Fixture");
 assert.equal((await b.list("leads")).length,0);
 await assert.rejects(()=>b.update("leads",row.id,{company:"other"}));
 assert.equal((await a.update("leads",row.id,{stage:"qualified"})).stage,"qualified");
});
test("superadmin grants and revokes employee role",async()=>{
 const db=database();
 const request=(id,address)=>new Request("https://example.com/api",{headers:{"oai-authenticated-user-id":id,"oai-authenticated-user-email":address}});
 const owner=await authorize(request("owner","owner@example.com"),db);
 assert.equal(owner.role,"superadmin");
 assert.equal(await authorize(request("staff","staff@example.com"),db),null);
 await manageUsers(db,owner,"POST",{email:"staff@example.com",role:"seo",active:"active"});
 const staff=await authorize(request("staff","staff@example.com"),db);
 assert.equal(staff.role,"seo");assert.equal(staff.workspace,"owner");
 await assert.rejects(()=>manageUsers(db,staff,"POST",{email:"staff@example.com",role:"admin"}));
 await manageUsers(db,owner,"POST",{email:"staff@example.com",role:"seo",active:"inactive"});
 assert.equal(await authorize(request("staff","staff@example.com"),db),null);
});
