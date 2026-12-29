// Zero-dependency tests for inventory calculations and offline assistant.
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const elements = new Map();
function element(id) {
  if (!elements.has(id)) elements.set(id, {
    value: id==="filter"?"all":"", innerHTML:"", textContent:"", hidden:false,
    classList:{add(){},remove(){},toggle(){}}, append(){}, setAttribute(){},removeAttribute(){}
  });
  return elements.get(id);
}
const context=vm.createContext({
  console,Intl,Date,Math,JSON,Number,String,FormData,
  document:{getElementById:element,querySelectorAll(){return []}},
  localStorage:{getItem(){return null},setItem(){}},
  window:{addEventListener(){}},location:{hash:"#overview",protocol:"file:"},
  history:{replaceState(){}},setTimeout,clearTimeout
});
vm.runInContext(fs.readFileSync(path.join(__dirname,"app.js"),"utf8"),context);
const run=code=>vm.runInContext(code,context);
assert.equal(run("state.products.length"),8);
assert.equal(run("totalUnits()"),339);
assert.equal(run("priority().length"),3);
assert.equal(run("status(state.products[5])"),"out");
assert.equal(run("recommend(state.products[5])"),16);
assert.match(run("offlineAnswer('What should I restock?')"),/Laptop sleeve/);
assert.match(run("offlineAnswer('Summarize inventory')"),/339 units/);
assert.match(run("offlineAnswer('EL-002')"),/5 available/);
assert.match(run("offlineAnswer('Most valuable products')"),/Highest inventory value/);
assert.equal(run("csvCell('=SUM(1,2)')"),'"\'=SUM(1,2)"');
assert.equal(run("esc('<script>')"),"&lt;script&gt;");
assert.equal(run("change(state.products.map(p=>p.id==='demo-0'?{...p,qty:44}:p),event('Wireless keyboard','Stock in',8,'Test'))"),true);
assert.equal(run("totalUnits()"),347);
assert.equal(run("state.activity[0].delta"),8);
assert.equal(run("state.products[0].qty"),44);
console.log("PASS: inventory totals, stock status, reorder recommendation, assistant, CSV protection, HTML escaping, persistence mutation and audit history.");
