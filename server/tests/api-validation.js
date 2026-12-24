const base = "http://localhost:5000/api";
const login = async (email, password) => {
  const r = await fetch(`${base}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  if (!r.ok) throw new Error(`Login failed: ${r.status} ${await r.text()}`);
  return (await r.json()).token;
};
const req = async (path, token, method = "GET", body) => fetch(`${base}${path}`, {
  method,
  headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  ...(body ? { body: JSON.stringify(body) } : {})
});
const today = new Date();
const date = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const slots = ["Morning (Fasting)", "After Breakfast", "After Lunch", "After Dinner"];
const token = await login("isolation-test@sweety.app", "TestPass123!");
const demo = await login("demo@sweety.app", "SweetyDemo@123");
const future = new Date(); future.setDate(future.getDate()+1);
let r = await req("/readings", token, "POST", { date:date(future), slot:slots[0], value:100 });
if (r.status !== 400) throw new Error("Future date validation failed");
console.log("PASS future date rejected");
const testDate = new Date(); testDate.setDate(testDate.getDate()-5);
const d = date(testDate);
const created = [];
for (const slot of slots) {
  r = await req("/readings", token, "POST", { date:d, slot, value:110 });
  if (r.status !== 201) throw new Error(`Reading creation failed: ${r.status} ${await r.text()}`);
  created.push(await r.json());
}
r = await req("/readings", token, "POST", { date:d, slot:slots[0], value:120 });
if (r.status !== 400) throw new Error(`Duplicate slot expected 409, got ${r.status}`);
console.log("PASS duplicate slot blocked");
r = await req(`/readings/${created[0].id}`, demo, "PUT", { date:d, slot:slots[0], value:120 });
if (r.status !== 404) throw new Error(`Cross-user update expected 404, got ${r.status}`);
r = await req(`/readings/${created[0].id}`, demo, "DELETE");
if (r.status !== 404) throw new Error(`Cross-user delete expected 404, got ${r.status}`);
const list = await req("/readings", demo);
const otherReadings = await list.json();
if (otherReadings.some(x => created.some(y => y.id === x.id))) throw new Error("Cross-user data leaked");
console.log("PASS user data isolation");
for (const x of created) await req(`/readings/${x.id}`, token, "DELETE");
console.log("PASS cleanup");
