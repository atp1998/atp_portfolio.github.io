"use strict";
const $ = id => document.getElementById(id);
const categories = ["Electronics","Office","Accessories","Other"];
const icons = {Electronics:"▣",Office:"▤",Accessories:"◇",Other:"▧"};
const seed = [
 ["Wireless keyboard","EL-001","Electronics",36,39000,12],
 ["USB-C docking station","EL-002","Electronics",5,89000,10],
 ["Wireless mouse","EL-003","Electronics",64,24000,15],
 ["A4 copy paper","OF-001","Office",120,6500,30],
 ["Desk organizer","OF-002","Office",22,16000,10],
 ["Laptop sleeve","AC-001","Accessories",0,28000,8],
 ["HDMI cable","AC-002","Accessories",7,12000,10],
 ["Shipping labels","OT-001","Other",85,4500,20]
].map(([name,sku,category,qty,price,reorder],i)=>({id:"demo-"+i,name,sku,category,qty,price,reorder,image:""}));
const KEY = "stockwise.portfolio.v1";
let state;
try { state=JSON.parse(localStorage.getItem(KEY)); } catch {}
if(!state || !Array.isArray(state.products) || !Array.isArray(state.activity)) state={products:seed,activity:[]};
let view="overview", editId=null, stockId=null, draftImage="", liveAI=false, imageReading=false;
const number = n => Number(n).toLocaleString("en-US");
const won = n => "₩"+number(n);
const esc = s => String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const status = p => p.qty===0?"out":p.qty<=p.reorder?"low":"healthy";
const labels={out:"Out of stock",low:"Low stock",healthy:"In stock"};
const priority = () => state.products.filter(p=>status(p)!=="healthy").sort((a,b)=>a.qty-b.qty || b.reorder-a.reorder);
const totalValue = () => state.products.reduce((s,p)=>s+p.qty*p.price,0);
const totalUnits = () => state.products.reduce((s,p)=>s+p.qty,0);
const recommend = p => Math.max(1,2*p.reorder-p.qty);
function thumbnail(p){return '<span class="thumb">'+(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.image||"")?'<img alt="" src="'+p.image+'">':esc(icons[p.category]||"▧"))+'</span>'}
let toastTimer;
function toast(message){$("toast").textContent=message;$("toast").classList.add("visible");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").classList.remove("visible"),3500)}
function save(next){try{localStorage.setItem(KEY,JSON.stringify(next));state=next;return true}catch{toast("Could not save. Browser storage may be full or blocked.");return false}}
function event(name,kind,delta,reason){return {name,kind,delta,reason,time:new Date().toISOString()}}
function change(products,activity){return save({products,activity:[activity,...state.activity].slice(0,200)})}
function render(){
 const lows=priority(), list=state.products;
 const cards=[["Product SKUs",number(list.length),"Distinct catalog items","▤"],["Units in stock",number(totalUnits()),"Across all categories","▦"],["Inventory value",won(totalValue()),"Quantity × unit cost","₩"],["Restock alerts",number(lows.length),lows.filter(p=>p.qty===0).length+" out of stock","!"]];
 $("metrics").innerHTML=cards.map(([label,val,sub,icon],i)=>'<div class="metric '+(i===3?"alert":"")+'"><div class="metric-top">'+label+'<span class="metric-icon">'+icon+'</span></div><strong>'+val+'</strong><p>'+sub+'</p></div>').join("");
 const values=categories.map(c=>list.filter(p=>p.category===c).reduce((n,p)=>n+p.qty,0));const max=Math.max(1,...values);
 $("chart").innerHTML=categories.map((c,i)=>'<div class="barrow"><span>'+c+'</span><div class="bartrack"><div class="bar" style="width:'+100*values[i]/max+'%"></div></div><b>'+number(values[i])+'</b></div>').join("");
 $("priorities").innerHTML=lows.slice(0,3).map(p=>'<div class="priority">'+thumbnail(p)+'<div class="pname">'+esc(p.name)+'<small>'+p.qty+' left · reorder at '+p.reorder+'</small></div><span class="need">+'+recommend(p)+' suggested</span></div>').join("")||'<p class="empty">All products have sufficient stock.</p>';
 renderTable();
 $("activity-list").innerHTML=state.activity.map(a=>'<div class="movement"><div><b>'+esc(a.name)+' · '+esc(a.kind)+'</b><small>'+esc(a.reason)+' · '+esc(new Date(a.time).toLocaleString())+'</small></div><strong>'+ (a.delta>0?"+":"")+number(a.delta)+'</strong></div>').join("")||'<p class="empty">No movements yet. Add a product or adjust its stock to get started.</p>';
}
function renderTable(){
 const q=$("search").value.trim().toLowerCase(), f=$("filter").value;
 const filtered=state.products.filter(p=>[p.name,p.sku,p.category].some(x=>x.toLowerCase().includes(q))&&(f==="all"||f===status(p)||(f==="low"&&status(p)==="out")));
 $("count").textContent=state.products.length+" products in your catalog";
 $("shown").textContent="Showing "+filtered.length+" of "+state.products.length+" products";
 $("products").innerHTML=filtered.map(p=>'<tr><td><div class="product">'+thumbnail(p)+'<div><b>'+esc(p.name)+'</b><small>'+esc(p.sku)+'</small></div></div></td><td>'+esc(p.category)+'</td><td><b>'+number(p.qty)+'</b><br><small>Min. '+number(p.reorder)+'</small></td><td>'+won(p.price)+'</td><td><span class="status '+status(p)+'">'+labels[status(p)]+'</span></td><td><div class="actions"><button class="action" data-action="stock" data-id="'+esc(p.id)+'">Adjust</button><button class="action" data-action="edit" data-id="'+esc(p.id)+'">Edit</button><button class="action danger" data-action="delete" data-id="'+esc(p.id)+'" aria-label="Delete '+esc(p.name)+'">×</button></div></td></tr>').join("")||'<tr><td colspan="6" class="empty">No matching products.</td></tr>';
}
function setView(v){if(!["overview","inventory","activity","assistant"].includes(v))v="overview";view=v;document.querySelectorAll(".view").forEach(el=>el.hidden=el.id!==v);$("table-section").hidden=!["overview","inventory"].includes(v);$("assistant-panel").hidden=!["overview","assistant"].includes(v);document.querySelectorAll(".nav").forEach(b=>{b.classList.toggle("active",b.dataset.view===v);if(b.dataset.view===v)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});$("crumb").textContent=({overview:"Overview",inventory:"Products",activity:"Stock movements",assistant:"AI assistant"})[v];if(location.hash!=="#"+v)history.replaceState(null,"","#"+v)}
document.querySelectorAll(".nav").forEach(b=>b.onclick=()=>setView(b.dataset.view));window.addEventListener("hashchange",()=>setView(location.hash.slice(1)));
$("search").oninput=renderTable;$("filter").onchange=renderTable;
$("review").onclick=()=>{setView("inventory");$("filter").value="low";renderTable()};
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>$(b.dataset.close).close());
function setImage(src){draftImage=src;$("image-preview").innerHTML=src?'<img alt="Product preview" src="'+src+'">':"▧";$("recognize").hidden=!liveAI||!src}
function openProduct(p){editId=p?.id||null;const form=$("product-form");form.reset();$("modal-title").textContent=p?"Edit product":"Add product";$("form-error").textContent="";for(const [key,val] of Object.entries(p||{name:"",sku:"",category:"Electronics",price:0,qty:0,reorder:5})){if(form.elements[key])form.elements[key].value=val}setImage(p?.image||"");$("product-dialog").showModal()}
$("add").onclick=()=>openProduct();
$("image").onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>2*1024*1024){$("form-error").textContent="Choose JPG, PNG or WebP under 2 MB.";return}
 imageReading=true;try{const bitmap=await createImageBitmap(file);const canvas=document.createElement("canvas");const scale=Math.min(1,640/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();setImage(canvas.toDataURL("image/jpeg",.75));$("form-error").textContent=""}catch{$("form-error").textContent="This image could not be decoded."}finally{imageReading=false}
};
$("product-form").onsubmit=e=>{e.preventDefault();if(imageReading)return;const f=new FormData(e.target), name=String(f.get("name")).trim(),sku=String(f.get("sku")).trim(),category=String(f.get("category")),price=Number(f.get("price")),qty=Number(f.get("qty")),reorder=Number(f.get("reorder"));
 if(!name||!sku||!categories.includes(category)||![price,qty,reorder].every(Number.isSafeInteger)||price<0||price>100000000||qty<0||qty>1000000||reorder<0||reorder>1000000){$("form-error").textContent="Enter valid product details.";return}
 if(state.products.some(p=>p.id!==editId&&p.sku.toLowerCase()===sku.toLowerCase())){$("form-error").textContent="This SKU already exists.";return}
 const old=state.products.find(p=>p.id===editId), product={id:editId||globalThis.crypto?.randomUUID?.()||("p-"+Date.now()+"-"+Math.random().toString(36).slice(2)),name,sku,category,price,qty,reorder,image:draftImage};
 if(change(old?state.products.map(p=>p.id===editId?product:p):[...state.products,product],event(name,old?"Edited":"Registered",qty-(old?.qty||0),old?"Product details updated":"New product"))){$("product-dialog").close();render();toast(old?"Product updated":"Product registered")}
};
$("products").onclick=e=>{const b=e.target.closest("button[data-action]");if(!b)return;const p=state.products.find(p=>p.id===b.dataset.id);if(!p)return;
 if(b.dataset.action==="edit")openProduct(p);
 if(b.dataset.action==="stock"){stockId=p.id;$("stock-name").textContent=p.name+" · "+p.qty+" units available";$("stock-form").reset();$("stock-error").textContent="";$("stock-dialog").showModal()}
 if(b.dataset.action==="delete"&&confirm("Delete "+p.name+"? This removes it from the catalog.")){if(change(state.products.filter(x=>x.id!==p.id),event(p.name,"Deleted",-p.qty,"Removed from catalog"))){render();toast("Product deleted")}}
};
$("stock-form").onsubmit=e=>{e.preventDefault();const p=state.products.find(p=>p.id===stockId);if(!p)return;const f=new FormData(e.target),amount=Number(f.get("amount")),direction=f.get("direction"),reason=String(f.get("reason")).trim(),delta=direction==="out"?-amount:amount;
 if(!Number.isSafeInteger(amount)||amount<=0||!reason||p.qty+delta<0||p.qty+delta>1000000){$("stock-error").textContent="Invalid quantity or insufficient stock. A reason is required.";return}
 if(change(state.products.map(x=>x.id===stockId?{...x,qty:x.qty+delta}:x),event(p.name,direction==="out"?"Stock out":"Stock in",delta,reason))){$("stock-dialog").close();render();toast("Stock movement recorded")}
};
function csvCell(v){let s=String(v);if(/^[=+\-@\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
$("export").onclick=()=>{const rows=[["SKU","Product","Category","Quantity","Unit cost (KRW)","Reorder point","Status"],...state.products.map(p=>[p.sku,p.name,p.category,p.qty,p.price,p.reorder,labels[status(p)]])];const blob=new Blob(["\ufeff"+rows.map(r=>r.map(csvCell).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="stockwise-inventory.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast("CSV exported")};
function offlineAnswer(q){
 const lower=q.toLowerCase(), lows=priority();
 if(/restock|shortage|reorder|low stock|out of stock|재고|부족/.test(lower))return lows.length?"Restock priorities (suggested target: twice the reorder point):\n"+lows.map(p=>"• "+p.name+": "+p.qty+" available; suggest ordering "+recommend(p)+".").join("\n")+"\nReview demand and supplier lead times before ordering.":"No products are at or below their reorder points.";
 if(/valuable|cost|value|expensive|가치/.test(lower))return state.products.length?"Highest inventory value (stock × unit cost):\n"+[...state.products].sort((a,b)=>b.qty*b.price-a.qty*a.price).slice(0,3).map(p=>"• "+p.name+": "+won(p.qty*p.price)).join("\n"):"Your catalog is empty.";
 const match=state.products.find(p=>lower.includes(p.name.toLowerCase())||lower.includes(p.sku.toLowerCase()));if(match)return match.name+" ("+match.sku+"): "+match.qty+" available, reorder point "+match.reorder+", unit cost "+won(match.price)+". Status: "+labels[status(match)]+".";
 if(/summary|summarize|inventory|total|overview|요약/.test(lower))return "Inventory summary\n• "+state.products.length+" product SKUs\n• "+number(totalUnits())+" units in stock\n• "+won(totalValue())+" inventory value\n• "+lows.length+" products need review ("+lows.filter(p=>p.qty===0).length+" out of stock).";
 return "Offline demo supports stock summaries, restock recommendations, inventory value and product lookup by exact name or SKU. Try one of the suggested questions, or configure Gemini for open-ended questions.";
}
function appendMessage(text,kind){const d=document.createElement("div");d.className=kind;d.textContent=text;$("chat").append(d);$("chat").scrollTop=$("chat").scrollHeight;return d}
let busy=false;
async function ask(q){if(busy||!q.trim())return;busy=true;$("ask-button").disabled=true;appendMessage(q,"user-msg");const output=appendMessage(liveAI?"Analyzing inventory…":"Preparing insight…","answer");
 try{if(liveAI){const r=await fetch("api/ask",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({question:q,products:state.products.map(({image,...p})=>p)})});if(!r.ok)throw Error("API unavailable");const result=await r.json();output.textContent="Gemini · "+result.answer}else output.textContent="Offline insight · "+offlineAnswer(q)}catch{output.textContent="Gemini unavailable. Offline insight · "+offlineAnswer(q)}finally{busy=false;$("ask-button").disabled=false;$("chat").scrollTop=$("chat").scrollHeight}}
$("ask-form").onsubmit=e=>{e.preventDefault();const q=$("question").value.trim();$("question").value="";ask(q)};document.querySelectorAll(".prompt").forEach(b=>b.onclick=()=>ask(b.textContent));
$("recognize").onclick=async()=>{if(!liveAI||!draftImage)return;$("recognize").disabled=true;$("form-error").textContent="Analyzing image…";try{const r=await fetch("api/recognize",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({image:draftImage})});if(!r.ok)throw Error();const data=await r.json();if(typeof data.name==="string")$("product-form").elements.name.value=data.name.slice(0,80);if(categories.includes(data.category))$("product-form").elements.category.value=data.category;$("form-error").textContent="AI suggestion added. Verify the product name and category before saving."}catch{$("form-error").textContent="Image analysis failed. Please enter details manually."}finally{$("recognize").disabled=false}};
async function checkAI(){try{const r=await fetch("api/status",{cache:"no-store"});if(!r.ok)return;const s=await r.json();if(s.gemini===true){liveAI=true;$("mode").innerHTML='<i></i> Gemini configured';$("assistant-desc").textContent="Gemini integration · sends catalog fields to Google when asked"}}catch{}}
$("today").textContent=new Date().toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric",year:"numeric"});render();setView(location.hash.slice(1));if(location.protocol!=="file:")checkAI();
