import { email, choice } from "./validation.mjs";
export async function authorize(request, db) {
    const id=request.headers.get("oai-authenticated-user-id");
    const address=request.headers.get("oai-authenticated-user-email");
    if(!id || !address) return null;
    // The first visitor is the owner of this newly created private Site.
    await db.prepare("INSERT OR IGNORE INTO workspace(id,owner_id,owner_email) VALUES(1,?,?)").bind(id,address.toLowerCase()).run();
    const workspace=await db.prepare("SELECT owner_id,owner_email FROM workspace WHERE id=1").first();
    if(workspace.owner_id===id)return {id,email:address,role:"superadmin",workspace:workspace.owner_id};
    const member=await db.prepare("SELECT role FROM members WHERE email=? AND active=1").bind(address.toLowerCase()).first();
    return member?{id,email:address,role:member.role,workspace:workspace.owner_id}:null;
}
export async function manageUsers(db,user,method,data) {
    if(user.role!=="superadmin")throw Error("Superadmin authorization required.");
    if(method==="GET"){
        const {results}=await db.prepare("SELECT email,role,active,created_at FROM members ORDER BY email").all();
        return {rows:[{email:user.email,role:"superadmin",active:1},...results]};
    }
    const address=email(data.email).toLowerCase();
    if(address===user.email.toLowerCase())throw Error("The superadmin account cannot be modified.");
    const role=choice(data.role,["seo","sales","manager","reviewer","admin"],"role");
    const active=data.active==="inactive"?0:1;
    await db.prepare("INSERT INTO members(email,role,active) VALUES(?,?,?) ON CONFLICT(email) DO UPDATE SET role=excluded.role,active=excluded.active").bind(address,role,active).run();
    return {email:address,role,active,note:"Employee must separately be granted hosted Site access and sign in using this exact email."};
}
