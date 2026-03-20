
const products = [
  { id: 1, name: "Catfish", price: 6500, image: "https://images.unsplash.com/photo-1574781330855-d0db8cc6a79c?auto=format&fit=crop&w=1200&q=80", description: "Fresh catfish, ideal for grilling and soup." },
  { id: 2, name: "Tilapia", price: 5800, image: "https://images.unsplash.com/photo-1615141982883-c7ad0e69fd62?auto=format&fit=crop&w=1200&q=80", description: "Clean, firm fish for home and restaurant meals." },
  { id: 3, name: "Croaker", price: 8500, image: "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=1200&q=80", description: "Rich flavor for stews and frying." },
  { id: 4, name: "Prawns", price: 12000, image: "https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?auto=format&fit=crop&w=1200&q=80", description: "Premium prawns for soups, rice dishes, and grills." },
  { id: 5, name: "Crabs", price: 10000, image: "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=1200&q=80", description: "Fresh crab for premium orders." },
  { id: 6, name: "Cleaning / Cutting", price: 500, image: "https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=1200&q=80", description: "Add-on service for order preparation." }
];

const modalContent = {
  choose:{title:"Choose Your Seafood",intro:"Browse available products and select the right seafood for your meal or bulk order.",bullets:["Catfish, tilapia, croaker, prawns, crabs, and add-on services are available.","Each product shows its current base price to make ordering simple.","You can add items one by one and build your cart before checkout.","Bulk orders can also start through WhatsApp for faster manual confirmation."]},
  review:{title:"Review Your Cart Before Checkout",intro:"Confirm your quantities, delivery fee, contact details, and total amount.",bullets:["Your cart updates dynamically as you add or remove items.","Delivery is currently set as a flat starter fee and can later be made location-based.","Fill in your name, phone number, and delivery address before checkout.","Reviewing your order first helps reduce fulfillment mistakes and delivery delays."]},
  pay:{title:"Choose How You Want to Pay",intro:"FreshCatch NG supports WhatsApp checkout now, with Paystack wired through Netlify Functions for secure initialization and verification.",bullets:["WhatsApp checkout sends your order summary directly for manual confirmation.","Paystack initializes transactions server-side and redirects to a secure checkout flow.","Verification is handled through a serverless function after the transaction reference returns.","Add your Paystack and Supabase keys before deployment."]},
  receive:{title:"Receive Fresh Seafood at Your Doorstep",intro:"After confirmation, FreshCatch NG prepares your order, coordinates delivery, and keeps your process simple.",bullets:["Orders are recorded in Supabase for real tracking.","Preparation may include cleaning, cutting, and packaging.","Delivery is arranged for your selected Lagos area.","The track order page lets customers check status by reference."]}
};

let cart = JSON.parse(localStorage.getItem("freshcatch-cart") || "[]");
const deliveryFee = 2000;
let supabaseClient = null;

function getSupabase() {
  if (supabaseClient) return supabaseClient;
  if (!window.supabase || !window.APP_CONFIG) return null;
  const conf = window.APP_CONFIG;
  if (!conf.supabaseUrl || conf.supabaseUrl.includes("YOUR_PROJECT")) return null;
  if (!conf.supabaseAnonKey || conf.supabaseAnonKey.includes("YOUR_SUPABASE")) return null;
  supabaseClient = window.supabase.createClient(conf.supabaseUrl, conf.supabaseAnonKey);
  return supabaseClient;
}

function naira(v) {
  return new Intl.NumberFormat("en-NG", {style:"currency", currency:"NGN", maximumFractionDigits:0}).format(v);
}
function saveCart(){ localStorage.setItem("freshcatch-cart", JSON.stringify(cart)); }

function initReveal() {
  const items = document.querySelectorAll(".fade-up");
  if (!items.length || !("IntersectionObserver" in window)) {
    items.forEach(el => el.classList.add("in-view"));
    return;
  }
  const io = new IntersectionObserver((entries)=> {
    entries.forEach(entry => { if (entry.isIntersecting) entry.target.classList.add("in-view"); });
  }, {threshold:0.12});
  items.forEach(el => io.observe(el));
}

function renderProducts() {
  const grid = document.getElementById("productGrid");
  if (!grid) return;
  grid.innerHTML = products.map(p => `
    <div class="card product-card fade-up">
      <img src="${p.image}" alt="${p.name}">
      <h3>${p.name}</h3>
      <p>${p.description}</p>
      <div class="price">${naira(p.price)}</div>
      <div class="product-actions"><button class="btn btn-primary" onclick="addToCart(${p.id})">Add to Cart</button></div>
    </div>
  `).join("");
  initReveal();
}

function addToCart(id) {
  const item = cart.find(x => x.id === id);
  if (item) item.qty += 1;
  else {
    const p = products.find(x => x.id === id);
    cart.push({id:p.id, name:p.name, price:p.price, qty:1});
  }
  saveCart();
  renderCart();
}

function updateQty(id, delta) {
  const item = cart.find(x => x.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter(x => x.id !== id);
  saveCart();
  renderCart();
}

function clearCart() { cart = []; saveCart(); renderCart(); }

function renderCart() {
  const list = document.getElementById("cartList");
  const empty = document.getElementById("emptyCart");
  if (!list || !empty) return;
  if (!cart.length) {
    empty.style.display = "block";
    list.innerHTML = "";
  } else {
    empty.style.display = "none";
    list.innerHTML = cart.map(item => `
      <div class="cart-row">
        <div><strong>${item.name}</strong><br><span>${naira(item.price)}</span></div>
        <div class="qty">
          <button onclick="updateQty(${item.id}, -1)">−</button>
          <strong>${item.qty}</strong>
          <button onclick="updateQty(${item.id}, 1)">+</button>
        </div>
      </div>
    `).join("");
  }
  const subtotal = cart.reduce((s,i)=> s + i.price * i.qty, 0);
  const delivery = cart.length ? deliveryFee : 0;
  const total = subtotal + delivery;
  const subtotalEl = document.getElementById("subtotal");
  const deliveryEl = document.getElementById("delivery");
  const totalEl = document.getElementById("total");
  if (subtotalEl) subtotalEl.textContent = naira(subtotal);
  if (deliveryEl) deliveryEl.textContent = naira(delivery);
  if (totalEl) totalEl.textContent = naira(total);
}

function openModal(key) {
  const modal = document.getElementById("infoModal");
  const overlay = document.getElementById("modalOverlay");
  if (!modal || !overlay) return;
  const body = modal.querySelector(".modal-body");
  const content = modalContent[key];
  if (!body || !content) return;
  body.innerHTML = `
    <div class="badge">${content.title}</div>
    <h2>${content.title}</h2>
    <p class="muted">${content.intro}</p>
    <ul class="feature-list">${content.bullets.map(b => `<li>${b}</li>`).join("")}</ul>
    <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:18px">
      <a class="btn btn-primary" href="#products" onclick="closeModal()">Continue</a>
      <a class="btn btn-outline" href="./track.html" onclick="animatePageLink(event, './track.html')">Track Order</a>
    </div>
  `;
  overlay.classList.add("open");
  modal.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  document.getElementById("modalOverlay")?.classList.remove("open");
  document.getElementById("infoModal")?.classList.remove("open");
  document.body.style.overflow = "";
}

function animatePageLink(event, href) {
  if (event) event.preventDefault();
  const el = document.getElementById("pageTransition");
  if (el) {
    el.classList.add("animate");
    setTimeout(() => { window.location.href = href; }, 420);
  } else {
    window.location.href = href;
  }
}

function getCheckoutData() {
  return {
    name: document.getElementById("customerName")?.value.trim() || "",
    phone: document.getElementById("customerPhone")?.value.trim() || "",
    address: document.getElementById("customerAddress")?.value.trim() || "",
    email: document.getElementById("customerEmail")?.value.trim() || "",
    paymentMethod: document.getElementById("paymentMethod")?.value || "whatsapp"
  };
}

async function createOrderRecord(reference, payload, status="pending") {
  const supa = getSupabase();
  if (!supa) return false;
  const record = {
    reference,
    customer_name: payload.name,
    customer_phone: payload.phone,
    customer_email: payload.email,
    delivery_address: payload.address,
    payment_method: payload.paymentMethod,
    amount_ngn: payload.total,
    items: payload.items,
    status
  };
  const { error } = await supa.from("orders").insert(record);
  if (error) {
    console.error(error);
    return false;
  }
  return true;
}

function whatsappMessage(order) {
  const lines = order.items.map(i => `- ${i.name} x${i.qty} (${naira(i.price * i.qty)})`).join("%0A");
  return `Hi FreshCatch NG, I want to place an order.%0A%0AReference: ${encodeURIComponent(order.reference)}%0AName: ${encodeURIComponent(order.name)}%0APhone: ${encodeURIComponent(order.phone)}%0AAddress: ${encodeURIComponent(order.address)}%0APayment: ${encodeURIComponent(order.paymentMethod)}%0A%0AItems:%0A${lines}%0A%0ATotal: ${encodeURIComponent(naira(order.total))}`;
}

async function checkout() {
  if (!cart.length) { alert("Your cart is empty."); return; }
  const {name, phone, address, email, paymentMethod} = getCheckoutData();
  if (!name || !phone || !address) { alert("Please fill in your name, phone, and address."); return; }

  const subtotal = cart.reduce((s,i)=> s + i.price * i.qty, 0);
  const total = subtotal + deliveryFee;
  const reference = "FC-" + Date.now();
  const order = {reference, name, phone, address, email, paymentMethod, items: cart, total};

  if (paymentMethod === "whatsapp") {
    await createOrderRecord(reference, order, "pending-confirmation");
    window.open(`https://wa.me/2348087156505?text=${whatsappMessage(order)}`, "_blank");
    return;
  }

  if (paymentMethod === "paystack") {
    try {
      const res = await fetch("/.netlify/functions/init-paystack", {
        method: "POST",
        headers: {"Content-Type":"application/json"},
        body: JSON.stringify({
          reference,
          email,
          amount: total,
          metadata: {name, phone, address, items: cart, paymentMethod: "paystack"},
          callback_url: `${window.location.origin}/track.html?reference=${encodeURIComponent(reference)}`
        })
      });
      const data = await res.json();
      if (!res.ok || !data.authorization_url) throw new Error(data.error || "Could not initialize payment");
      window.location.href = data.authorization_url;
    } catch (err) {
      alert(err.message || "Payment initialization failed.");
    }
  }
}

async function lookupOrder(reference) {
  const supa = getSupabase();
  if (!supa) return null;
  const { data, error } = await supa.from("orders").select("*").eq("reference", reference).limit(1).maybeSingle();
  if (error) return null;
  return data;
}

async function verifyOrderOnTrackPage() {
  const result = document.getElementById("trackResult");
  const refInput = document.getElementById("referenceInput");
  const trackBtn = document.getElementById("trackBtn");
  if (!result || !refInput || !trackBtn) return;

  const params = new URLSearchParams(window.location.search);
  const queryRef = params.get("reference");
  if (queryRef) refInput.value = queryRef;

  async function runLookup() {
    const reference = refInput.value.trim();
    if (!reference) {
      result.style.display = "block";
      result.innerHTML = "Enter an order reference.";
      return;
    }

    const dbOrder = await lookupOrder(reference);
    if (dbOrder) {
      result.style.display = "block";
      result.innerHTML = `
        <div class="status-pill">${dbOrder.status}</div>
        <p><strong>Reference:</strong> ${dbOrder.reference}</p>
        <p><strong>Customer:</strong> ${dbOrder.customer_name || ""}</p>
        <p><strong>Amount:</strong> ${naira(dbOrder.amount_ngn || 0)}</p>
        <p><strong>Payment:</strong> ${dbOrder.payment_method || ""}</p>
        <p><strong>Updated:</strong> ${dbOrder.updated_at || dbOrder.created_at || ""}</p>
      `;
      return;
    }

    try {
      const res = await fetch(`/.netlify/functions/verify-paystack?reference=${encodeURIComponent(reference)}`);
      const data = await res.json();
      if (res.ok && data.status) {
        result.style.display = "block";
        result.innerHTML = `
          <div class="status-pill">${data.data.status}</div>
          <p><strong>Reference:</strong> ${reference}</p>
          <p><strong>Amount:</strong> ${naira((data.data.amount || 0) / 100)}</p>
          <p><strong>Paid at:</strong> ${data.data.paid_at || "Pending"}</p>
        `;
      } else {
        result.style.display = "block";
        result.innerHTML = `<p>No order found for reference <strong>${reference}</strong>.</p>`;
      }
    } catch (e) {
      result.style.display = "block";
      result.innerHTML = `<p>No order found for reference <strong>${reference}</strong>.</p>`;
    }
  }

  trackBtn.addEventListener("click", runLookup);
  if (queryRef) runLookup();
}

function initSeaAnimation() {
  const canvas = document.getElementById("seaCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const wrap = canvas.parentElement;

  let fishes = [], bubbles = [], crabs = [], jellies = [], starfishes = [], shrimps = [], turtles = [];

  function resize() {
    const rect = wrap.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(rect.height * dpr);
    canvas.style.width = rect.width + "px";
    canvas.style.height = rect.height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const w = rect.width, h = rect.height;
    fishes = Array.from({ length: 12 }).map((_, i) => ({
      x: Math.random() * w, y: 40 + Math.random() * (h - 120),
      s: 0.55 + Math.random() * 1.2, speed: 0.4 + Math.random() * 1.1,
      dir: Math.random() > 0.5 ? 1 : -1, hue: [190,198,202,210,174,24][i % 6],
      wobble: Math.random() * Math.PI * 2
    }));
    bubbles = Array.from({ length: 34 }).map(() => ({
      x: Math.random() * w, y: Math.random() * h,
      r: 1.5 + Math.random() * 4.5, speed: 0.5 + Math.random() * 1.4,
      alpha: 0.16 + Math.random() * 0.34
    }));
    crabs = Array.from({ length: 4 }).map((_, i) => ({
      x: 40 + i * (w / 4) + Math.random() * 30, y: h - 36 - Math.random() * 8,
      s: 0.8 + Math.random() * 0.6, dir: Math.random() > 0.5 ? 1 : -1, step: Math.random() * 6.28
    }));
    jellies = Array.from({ length: 3 }).map(() => ({
      x: 60 + Math.random() * (w - 120), y: 80 + Math.random() * (h * 0.45),
      s: 0.8 + Math.random() * 0.8, phase: Math.random() * 6.28
    }));
    starfishes = Array.from({ length: 5 }).map(() => ({
      x: 30 + Math.random() * (w - 60), y: h - 18 - Math.random() * 24,
      s: 0.5 + Math.random() * 0.7, rot: Math.random() * 6.28
    }));
    shrimps = Array.from({ length: 5 }).map(() => ({
      x: Math.random() * w, y: 100 + Math.random() * (h * 0.55),
      s: 0.45 + Math.random() * 0.45, speed: 0.5 + Math.random() * 0.6, dir: Math.random() > 0.5 ? 1 : -1, phase: Math.random() * 6.28
    }));
    turtles = Array.from({ length: 2 }).map(() => ({
      x: Math.random() * w, y: 90 + Math.random() * (h * 0.35),
      s: 0.8 + Math.random() * 0.5, speed: 0.18 + Math.random() * 0.18, dir: Math.random() > 0.5 ? 1 : -1, phase: Math.random() * 6.28
    }));
  }
  resize();
  window.addEventListener("resize", resize);

  function drawFish(f, t) {
    const size = 24 * f.s;
    const tailSwing = Math.sin(t * 0.008 + f.wobble) * 8 * f.s;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.dir, 1);

    ctx.globalAlpha = 0.14;
    ctx.fillStyle = "#082f49";
    ctx.beginPath();
    ctx.ellipse(0, size * 0.45, size * 1.05, size * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    const grad = ctx.createLinearGradient(-size, 0, size, 0);
    grad.addColorStop(0, `hsla(${f.hue}, 85%, 72%, 1)`);
    grad.addColorStop(0.55, `hsla(${f.hue + 8}, 90%, 58%, 1)`);
    grad.addColorStop(1, `hsla(${f.hue + 18}, 90%, 38%, 1)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-size * 1.05, 0);
    ctx.quadraticCurveTo(-size * 0.2, -size * 0.95, size * 0.95, 0);
    ctx.quadraticCurveTo(-size * 0.2, size * 0.95, -size * 1.05, 0);
    ctx.fill();

    ctx.fillStyle = `hsla(${f.hue + 14}, 90%, 34%, 1)`;
    ctx.beginPath();
    ctx.moveTo(-size * 1.05, 0);
    ctx.lineTo(-size * 1.6, -size * 0.55 + tailSwing * 0.08);
    ctx.lineTo(-size * 1.45, 0);
    ctx.lineTo(-size * 1.6, size * 0.55 - tailSwing * 0.08);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = `hsla(${f.hue + 10}, 85%, 35%, .95)`;
    ctx.beginPath();
    ctx.moveTo(-size * 0.05, -size * 0.08);
    ctx.lineTo(size * 0.18, -size * 0.9);
    ctx.lineTo(size * 0.42, -size * 0.1);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-size * 0.15, size * 0.12);
    ctx.lineTo(size * 0.12, size * 0.62);
    ctx.lineTo(size * 0.35, size * 0.12);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(size * 0.58, -size * 0.1, size * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#082f49";
    ctx.beginPath();
    ctx.arc(size * 0.62, -size * 0.08, size * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawCrab(c, t) {
    const x = c.x + Math.sin(t * 0.002 + c.step) * 10;
    const y = c.y + Math.sin(t * 0.003 + c.step) * 2;
    const s = 15 * c.s;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(c.dir, 1);
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.ellipse(0, 0, s, s * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = -2; i <= 2; i++) {
      if (i === 0) continue;
      ctx.strokeStyle = "#b91c1c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(i * 3, s * 0.2);
      ctx.lineTo(i * 7, s * 0.75);
      ctx.stroke();
    }
    ctx.strokeStyle = "#b91c1c";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-s * 0.55, -2); ctx.lineTo(-s * 1.05, -s * 0.45);
    ctx.moveTo(s * 0.55, -2); ctx.lineTo(s * 1.05, -s * 0.45);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-s * 1.1, -s * 0.5, s * 0.16, 0.2, 5.1);
    ctx.arc(s * 1.1, -s * 0.5, s * 0.16, -2.0, 2.9);
    ctx.stroke();
    ctx.restore();
  }

  function drawJelly(j, t) {
    const x = j.x + Math.sin(t * 0.001 + j.phase) * 18;
    const y = j.y + Math.sin(t * 0.002 + j.phase) * 10;
    const s = 18 * j.s;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "rgba(244, 114, 182, 0.45)";
    ctx.beginPath();
    ctx.moveTo(-s, 0);
    ctx.quadraticCurveTo(0, -s * 1.4, s, 0);
    ctx.quadraticCurveTo(0, s * 0.5, -s, 0);
    ctx.fill();
    ctx.strokeStyle = "rgba(244, 114, 182, 0.55)";
    ctx.lineWidth = 1.4;
    for (let i = -3; i <= 3; i += 2) {
      ctx.beginPath();
      ctx.moveTo(i * 3, s * 0.15);
      ctx.bezierCurveTo(i * 4, s * 0.7, i * 6, s * 1.2 + Math.sin(t * 0.01 + i) * 4, i * 2, s * 1.8);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStarfish(s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot);
    const r1 = 9 * s.s, r2 = 4 * s.s;
    ctx.fillStyle = "#fb923c";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI / 5) * i;
      const r = i % 2 === 0 ? r1 : r2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawShrimp(s, t) {
    const x = s.x, y = s.y + Math.sin(t * 0.004 + s.phase) * 6;
    const size = 12 * s.s;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s.dir, 1);
    ctx.strokeStyle = "#f97316";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, size, 0.3, 5.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(size * 0.8, -size * 0.1);
    ctx.lineTo(size * 1.55, -size * 0.6);
    ctx.moveTo(size * 0.72, size * 0.1);
    ctx.lineTo(size * 1.45, size * 0.55);
    ctx.stroke();
    ctx.restore();
  }

  function drawTurtle(tu, t) {
    const x = tu.x, y = tu.y + Math.sin(t * 0.002 + tu.phase) * 8;
    const s = 20 * tu.s;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(tu.dir, 1);
    ctx.fillStyle = "#065f46";
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 1.15, s * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#10b981";
    ctx.beginPath(); ctx.arc(s * 1.18, -2, s * 0.24, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-s * 0.55, -s * 0.72, s * 0.42, s * 0.18, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-s * 0.55, s * 0.72, s * 0.42, s * 0.18, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s * 0.2, -s * 0.85, s * 0.35, s * 0.15, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s * 0.2, s * 0.85, s * 0.35, s * 0.15, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function animate(t) {
    const w = wrap.clientWidth, h = wrap.clientHeight;
    ctx.clearRect(0, 0, w, h);

    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#7dd3fc");
    g.addColorStop(0.2, "#38bdf8");
    g.addColorStop(0.45, "#0ea5e9");
    g.addColorStop(0.75, "#0369a1");
    g.addColorStop(1, "#083344");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.globalAlpha = 0.07;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      const rx = (i + 1) * w / 6 + Math.sin(t * 0.0005 + i) * 30;
      ctx.moveTo(rx - 45, 0);
      ctx.lineTo(rx + 8, h * 0.58);
      ctx.lineTo(rx + 80, h * 0.58);
      ctx.lineTo(rx + 8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.strokeStyle = "rgba(255,255,255,.16)";
    ctx.lineWidth = 2;
    for (let j = 0; j < 4; j++) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 10) {
        const y = 28 + j * 18 + Math.sin(x * 0.02 + t * 0.0012 + j) * 5;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    for (let i = 0; i < 9; i++) {
      const x = 26 + i * (w / 9) + Math.sin(t * 0.0007 + i) * 8;
      ctx.strokeStyle = i % 2 === 0 ? "rgba(16,185,129,.5)" : "rgba(45,212,191,.45)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.bezierCurveTo(x - 14, h - 40, x + 18, h - 95, x + Math.sin(t * 0.001 + i) * 10, h - 150);
      ctx.stroke();
    }

    for (let i = 0; i < 7; i++) {
      const x = 40 + i * (w / 7);
      ctx.strokeStyle = i % 2 === 0 ? "rgba(251,113,133,.55)" : "rgba(251,146,60,.55)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x, h - 28);
      ctx.moveTo(x, h - 20); ctx.lineTo(x - 12, h - 38);
      ctx.moveTo(x, h - 18); ctx.lineTo(x + 14, h - 40);
      ctx.stroke();
    }

    bubbles.forEach(b => {
      b.y -= b.speed;
      if (b.y < -10) { b.y = h + 10; b.x = Math.random() * w; }
      ctx.save();
      ctx.globalAlpha = b.alpha;
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    });

    starfishes.forEach(drawStarfish);

    fishes.forEach((f, idx) => {
      f.x += f.speed * f.dir;
      f.y += Math.sin(t * 0.0015 + f.wobble + idx) * 0.35;
      if (f.dir === 1 && f.x > w + 80) { f.x = -100; f.y = 50 + Math.random() * (h - 110); }
      if (f.dir === -1 && f.x < -100) { f.x = w + 80; f.y = 50 + Math.random() * (h - 110); }
      drawFish(f, t);
    });

    shrimps.forEach(s => {
      s.x += s.speed * s.dir;
      if (s.dir === 1 && s.x > w + 40) s.x = -50;
      if (s.dir === -1 && s.x < -50) s.x = w + 40;
      drawShrimp(s, t);
    });

    turtles.forEach(tu => {
      tu.x += tu.speed * tu.dir;
      if (tu.dir === 1 && tu.x > w + 70) tu.x = -90;
      if (tu.dir === -1 && tu.x < -90) tu.x = w + 70;
      drawTurtle(tu, t);
    });

    jellies.forEach(j => drawJelly(j, t));
    crabs.forEach(c => drawCrab(c, t));

    requestAnimationFrame(animate);
  }

  requestAnimationFrame(animate);
}

document.addEventListener("DOMContentLoaded", () => {
  renderProducts();
  renderCart();
  initReveal();
  verifyOrderOnTrackPage();
  document.getElementById("modalOverlay")?.addEventListener("click", closeModal);
  initSeaAnimation();
});
