export const divisions = ["SIM", "DRN", "MRO", "FTO", "AELP"];
export const approvedHosts = ["fwstc.in", "www.fwstc.in", "flywingsmro.com", "www.flywingsmro.com", "flywingsdrone.in", "www.flywingsdrone.in"];

export function required(value, label, limit = 500) {
    const cleaned = String(value ?? "").trim();
    if (!cleaned || cleaned.length > limit) throw new Error(label + " is required (maximum " + limit + " characters).");
    return cleaned;
}
export function choice(value, values, label) {
    if (!values.includes(value)) throw new Error("Invalid " + label + ".");
    return value;
}
export function number(value, label, lower = 0, upper = 100) {
    if (value === "" || value === null || value === undefined || !Number.isFinite(Number(value)) || Number(value)<lower || Number(value)>upper) throw new Error("Invalid " + label + ".");
    return Number(value);
}
export function publicUrl(value, restricted = false) {
    let url;
    try { url = new URL(value); } catch { throw new Error("Enter a valid HTTPS URL."); }
    if (url.protocol !== "https:" || url.username || url.password || url.port || (restricted && !approvedHosts.includes(url.hostname))) {
        throw new Error(restricted ? "Only approved FWSTCL group HTTPS hosts can be audited." : "Use an HTTPS URL.");
    }
    url.hash = "";
    return url;
}
export function recordId(value) {
    const id = number(value,"record ID",1,Number.MAX_SAFE_INTEGER);
    if (!Number.isInteger(id)) throw new Error("Invalid record ID.");
    return id;
}
export function email(value) {
    const text = required(value,"Email",190);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) throw new Error("Invalid email.");
    return text;
}
export function date(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value))) throw new Error("Invalid date.");
    return value;
}
