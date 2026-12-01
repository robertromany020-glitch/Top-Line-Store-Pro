(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const cfg = window.TOPLINE_CONFIG || {};
  const configured = cfg.supabaseUrl?.startsWith("https://") && cfg.supabaseAnonKey && !cfg.supabaseAnonKey.includes("PASTE_");
  const db = configured && window.supabase ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey) : null;
  let session = null, profile = null, products = [], cart = [], orders = [], authMode = "login", editingProduct = null;
  const money = n => new Intl.NumberFormat("ar-EG",{maximumFractionDigits:2}).format(Number(n)||0) + " ج.م";
  const escapeHtml = s => String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const toast = msg => { const el=$("#toast"); el.textContent=msg; el.classList.add("show"); setTimeout(()=>el.classList.remove("show"),2600); };
  const demoProducts = [
    {id:"demo1",name:"سماعة لاسلكية Pro",category:"إكسسوارات",price:650,cost:420,stock:12,description:"صوت واضح وتصميم مريح للاستخدام اليومي.",image_url:""},
    {id:"demo2",name:"شاحن سريع Type-C",category:"إكسسوارات",price:280,cost:150,stock:25,description:"شحن سريع وآمن للأجهزة المتوافقة.",image_url:""},
    {id:"demo3",name:"حافظة موبايل شفافة",category:"إكسسوارات",price:120,cost:55,stock:30,description:"حماية عملية بتصميم بسيط.",image_url:""},
    {id:"demo4",name:"خدمة فحص وصيانة",category:"صيانة",price:200,cost:80,stock:99,description:"فحص مبدئي للجهاز وتحديد العطل.",image_url:""}
  ];
  function showView(view){ $("#storeView").classList.toggle("hidden",view!=="store"); $("#dashboardView").classList.toggle("hidden",view!=="dashboard"); $$(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.view===view)); if(view==="dashboard") loadDashboard(); }
  function open(id){$("#"+id).classList.remove("hidden")} function close(id){$("#"+id).classList.add("hidden")}
  function statusLabel(s){return ({new:"جديد",processing:"قيد التجهيز",completed:"مكتمل",cancelled:"ملغي"})[s]||s}
  function statusClass(s){return "status status-"+s}
  async function loadProducts(){
    if(db){const {data,error}=await db.from("products").select("*").eq("is_active",true).order("created_at",{ascending:false});if(error){console.error(error);products=[]}else products=data||[];}
    else products=demoProducts;
    renderProducts();
  }
  function renderProducts(){
    const term=$("#searchInput").value.trim().toLowerCase(), cat=$("#categoryFilter").value;
    const list=products.filter(p=>(!cat||p.category===cat)&&(!term||(p.name||"").toLowerCase().includes(term)));
    $("#productGrid").innerHTML=list.length?list.map(p=>`<article class="product-card"><div class="product-image">${p.image_url?`<img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" loading="lazy">`:'<span class="product-placeholder">✧</span>'}</div><div class="product-info"><span class="product-category">${escapeHtml(p.category||"أخرى")}</span><h3>${escapeHtml(p.name)}</h3><p>${escapeHtml(p.description||"منتج من مجموعة TOP LINE")}</p><div class="product-foot"><span class="price">${money(p.price)}</span><button class="add-cart" data-add="${p.id}" ${Number(p.stock)<=0?'disabled':''}>${Number(p.stock)<=0?'نفد':'أضف للسلة +'}</button></div></div></article>`).join(""):'<div class="empty">لا توجد منتجات مطابقة حالياً.</div>';
    $("#cartCount").textContent=cart.reduce((a,x)=>a+x.qty,0);
  }
  function renderCart(){
    $("#cartItems").innerHTML=cart.length?cart.map(x=>`<div class="cart-row"><div><b>${escapeHtml(x.name)}</b><small>${money(x.price)} للقطعة</small></div><div class="qty-control"><button data-qty="${x.id}" data-delta="-1">−</button><b>${x.qty}</b><button data-qty="${x.id}" data-delta="1">+</button></div></div>`).join(""):'<div class="empty">السلة فارغة. اختار منتجاتك الأول.</div>';
    $("#cartTotal").textContent=money(cart.reduce((a,x)=>a+x.price*x.qty,0));$("#cartCount").textContent=cart.reduce((a,x)=>a+x.qty,0);
  }
  async function loadOrders(){
    if(!db||!session||!profile||!["admin","staff"].includes(profile.role)){orders=[];return;}
    const {data,error}=await db.from("orders").select("*,order_items(*)").order("created_at",{ascending:false}).limit(100);
    if(error){console.error(error);toast("تعذر تحميل الطلبات");orders=[]}else orders=data||[];
  }
  async function loadDashboard(){
    if(!profile||!["admin","staff"].includes(profile.role)){toast("لوحة الإدارة متاحة للموظفين فقط");showView("store");return;}
    await loadProducts();await loadOrders();
    $("#userPill").textContent=(profile.full_name||session.user.email)+" · "+(profile.role==="admin"?"مدير":"موظف");
    $("#statProducts").textContent=products.length;$("#statOrders").textContent=orders.length;$("#statNew").textContent=orders.filter(o=>o.status==="new").length;
    $("#statRevenue").textContent=money(orders.filter(o=>o.status==="completed").reduce((a,o)=>a+Number(o.total),0));
    renderRecent();renderAdminProducts();renderAdminOrders();
  }
  function renderRecent(){const rows=orders.slice(0,5);$("#recentOrders").innerHTML=tableOrders(rows,false)}
  function tableOrders(rows,actions){
    if(!rows.length)return '<div class="empty">لا توجد طلبات حتى الآن.</div>';
    return `<table><thead><tr><th>رقم الطلب</th><th>العميل</th><th>الإجمالي</th><th>الحالة</th>${actions?'<th>إجراءات</th>':''}</tr></thead><tbody>${rows.map(o=>`<tr><td>#${String(o.id).slice(0,8)}</td><td>${escapeHtml(o.customer_name||"عميل")}</td><td>${money(o.total)}</td><td><span class="${statusClass(o.status)}">${statusLabel(o.status)}</span></td>${actions?`<td><button class="table-action" data-order="${o.id}">تفاصيل</button><select class="table-action" data-status="${o.id}"><option value="new" ${o.status==="new"?"selected":""}>جديد</option><option value="processing" ${o.status==="processing"?"selected":""}>قيد التجهيز</option><option value="completed" ${o.status==="completed"?"selected":""}>مكتمل</option><option value="cancelled" ${o.status==="cancelled"?"selected":""}>ملغي</option></select></td>`:''}</tr>`).join("")}</tbody></table>`;
  }
  function renderAdminProducts(){
    $("#adminProducts").innerHTML=products.length?`<table><thead><tr><th>المنتج</th><th>القسم</th><th>السعر</th><th>المخزون</th><th>إجراءات</th></tr></thead><tbody>${products.map(p=>`<tr><td>${escapeHtml(p.name)}</td><td>${escapeHtml(p.category)}</td><td>${money(p.price)}</td><td>${p.stock}</td><td><button class="table-action" data-edit="${p.id}">تعديل</button><button class="table-action" data-delete="${p.id}">حذف</button></td></tr>`).join("")}</tbody></table>`:'<div class="empty">لا توجد منتجات. اضغط إضافة منتج.</div>';
  }
  function renderAdminOrders(){const filter=$("#orderStatusFilter").value;$("#adminOrders").innerHTML=tableOrders(orders.filter(o=>!filter||o.status===filter),true)}
  async function refreshAuth(){
    if(!db)return;
    const {data}=await db.auth.getSession();session=data.session;
    if(session){const {data:p}=await db.from("profiles").select("*").eq("id",session.user.id).single();profile=p||null;}
    updateAuthUI();
  }
  function updateAuthUI(){
    const staff=profile&&["admin","staff"].includes(profile.role);
    $$(".admin-only").forEach(x=>x.classList.toggle("hidden",!staff));
    $("#authOpen").classList.toggle("hidden",!!session);$("#logoutBtn").classList.toggle("hidden",!session);
  }
  async function submitAuth(e){
    e.preventDefault();if(!db){$("#authMessage").textContent="اربط المشروع بـ Supabase أولاً من ملف config.js ثم أعد تحميل الصفحة.";return;}
    const email=$("#authEmail").value.trim(),password=$("#authPassword").value,name=$("#authName").value.trim();
    $("#authSubmit").disabled=true;$("#authMessage").textContent="جارٍ التنفيذ...";
    let result;
    if(authMode==="login")result=await db.auth.signInWithPassword({email,password});
    else result=await db.auth.signUp({email,password,options:{data:{full_name:name}}});
    $("#authSubmit").disabled=false;
    if(result.error){$("#authMessage").textContent=result.error.message;return;}
    if(authMode==="signup"&&!result.data.session){$("#authMessage").textContent="تم إنشاء الحساب. راجع بريدك لتأكيد الحساب.";return;}
    await refreshAuth();close("authOverlay");toast("تم تسجيل الدخول بنجاح");
  }
  async function submitProduct(e){
    e.preventDefault();if(!db){$("#productMessage").textContent="قاعدة البيانات غير مربوطة بعد. المنتجات المعروضة حالياً تجريبية.";return;}
    if(profile?.role!=="admin"){toast("إضافة المنتجات متاحة للمدير فقط");return;}
    const id=$("#productId").value;
    const payload={name:$("#pName").value.trim(),category:$("#pCategory").value,price:Number($("#pPrice").value),cost:Number($("#pCost").value||0),stock:Number($("#pStock").value),image_url:$("#pImage").value.trim()||null,description:$("#pDescription").value.trim(),is_active:true};
    const q=id?db.from("products").update(payload).eq("id",id):db.from("products").insert(payload);
    const {error}=await q;if(error){$("#productMessage").textContent=error.message;return;}
    close("productOverlay");$("#productForm").reset();await loadDashboard();toast("تم حفظ المنتج");
  }
  function productModal(p=null){
    editingProduct=p;$("#productForm").reset();$("#productId").value=p?.id||"";$("#productModalTitle").textContent=p?"تعديل منتج":"إضافة منتج";
    if(p){$("#pName").value=p.name;$("#pCategory").value=p.category;$("#pPrice").value=p.price;$("#pCost").value=p.cost||0;$("#pStock").value=p.stock;$("#pImage").value=p.image_url||"";$("#pDescription").value=p.description||"";}
    $("#productMessage").textContent="";open("productOverlay");
  }
  async function deleteProduct(id){
    if(!confirm("متأكد إنك عايز تخفي المنتج من المتجر؟"))return;
    if(!db){toast("اربط قاعدة البيانات أولاً");return;}
    const {error}=await db.from("products").update({is_active:false}).eq("id",id);
    if(error){toast(error.message);return;}await loadDashboard();toast("تم إخفاء المنتج");
  }
  async function checkout(){
    if(!cart.length){toast("السلة فارغة");return;}
    if(!session){close("cartOverlay");authMode="login";updateAuthForm();open("authOverlay");toast("سجّل دخولك لإتمام الطلب");return;}
    if(!db){toast("اربط قاعدة البيانات لإرسال الطلبات وحفظها");return;}
    const total=cart.reduce((a,x)=>a+x.price*x.qty,0);
    const {data:ord,error}=await db.from("orders").insert({customer_id:session.user.id,customer_name:profile?.full_name||session.user.email,total,status:"new"}).select().single();
    if(error){toast(error.message);return;}
    const items=cart.map(x=>({order_id:ord.id,product_id:x.id,product_name:x.name,unit_price:x.price,quantity:x.qty,line_total:x.price*x.qty}));
    const {error:itemError}=await db.from("order_items").insert(items);
    if(itemError){toast("تم إنشاء الطلب لكن تعذر حفظ تفاصيله: "+itemError.message);return;}
    cart=[];renderCart();close("cartOverlay");toast("تم إرسال طلبك بنجاح");
  }
  async function updateOrderStatus(id,status){
    if(!db||!["admin","staff"].includes(profile?.role))return;
    const {error}=await db.from("orders").update({status}).eq("id",id);
    if(error){toast(error.message);return;}await loadDashboard();toast("تم تحديث حالة الطلب");
  }
  async function showOrder(id){
    const o=orders.find(x=>x.id===id);if(!o)return;
    const items=o.order_items||[];
    $("#orderModalTitle").textContent="طلب #"+String(o.id).slice(0,8);
    $("#orderDetails").innerHTML=`<p>العميل: ${escapeHtml(o.customer_name||"—")}</p><p>الإجمالي: <b>${money(o.total)}</b></p><p>الحالة: ${statusLabel(o.status)}</p><hr>${items.map(i=>`<p>${escapeHtml(i.product_name)} × ${i.quantity} — ${money(i.line_total)}</p>`).join("")}`;
    open("orderOverlay");
  }
  function updateAuthForm(){const signup=authMode==="signup";$("#authTitle").textContent=signup?"إنشاء حساب جديد":"تسجيل الدخول";$("#authSubmit").textContent=signup?"إنشاء الحساب":"دخول";$("#nameField").classList.toggle("hidden",!signup);$("#authSwitch").textContent=signup?"لديك حساب؟ تسجيل الدخول":"إنشاء حساب جديد";$("#authMessage").textContent="";}
  document.addEventListener("click",async e=>{
    const add=e.target.closest("[data-add]");if(add){const p=products.find(x=>String(x.id)===add.dataset.add);if(p){const item=cart.find(x=>String(x.id)===String(p.id));if(item)item.qty++;else cart.push({id:p.id,name:p.name,price:Number(p.price),qty:1});renderCart();toast("اتضاف للسلة");}}
    const qty=e.target.closest("[data-qty]");if(qty){const x=cart.find(x=>String(x.id)===qty.dataset.qty);if(x){x.qty+=Number(qty.dataset.delta);if(x.qty<=0)cart=cart.filter(y=>y!==x);renderCart();}}
    const closeBtn=e.target.closest("[data-close]");if(closeBtn)close(closeBtn.dataset.close);
    const view=e.target.closest("[data-view]");if(view)showView(view.dataset.view);
    const panel=e.target.closest("[data-panel]");if(panel){$$(".side-link").forEach(x=>x.classList.toggle("selected",x===panel));$$(".dash-panel").forEach(x=>x.classList.add("hidden"));$("#"+panel.dataset.panel+"Panel").classList.remove("hidden");$("#panelTitle").textContent=panel.querySelector("span").textContent;}
    const jump=e.target.closest("[data-jump]");if(jump){$$(".side-link").find(x=>x.dataset.panel===jump.dataset.jump)?.click();}
    const edit=e.target.closest("[data-edit]");if(edit)productModal(products.find(p=>String(p.id)===edit.dataset.edit));
    const del=e.target.closest("[data-delete]");if(del)deleteProduct(del.dataset.delete);
    const order=e.target.closest("[data-order]");if(order)showOrder(order.dataset.order);
  });
  $("#cartOpen").onclick=()=>{renderCart();open("cartOverlay")};$("#authOpen").onclick=()=>{authMode="login";updateAuthForm();open("authOverlay")};$("#logoutBtn").onclick=async()=>{if(db)await db.auth.signOut();session=null;profile=null;updateAuthUI();showView("store");toast("تم تسجيل الخروج")};
  $("#authForm").onsubmit=submitAuth;$("#authSwitch").onclick=()=>{authMode=authMode==="login"?"signup":"login";updateAuthForm()};
  $("#productForm").onsubmit=submitProduct;$("#addProductBtn").onclick=()=>productModal();$("#checkoutBtn").onclick=checkout;
  $("#searchInput").oninput=renderProducts;$("#categoryFilter").onchange=renderProducts;$("#orderStatusFilter").onchange=renderAdminOrders;
  $("#adminOrders").addEventListener("change",e=>{if(e.target.dataset.status)updateOrderStatus(e.target.dataset.status,e.target.value)});
  $("#year").textContent=new Date().getFullYear();
  if(db){refreshAuth().then(loadProducts);db.auth.onAuthStateChange(()=>setTimeout(refreshAuth,0));}
  else {loadProducts();$("#authOpen").title="يلزم إعداد Supabase لتفعيل الحسابات والطلبات";console.warn("Supabase is not configured. Demo storefront only.");}
})();