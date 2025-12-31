// ===============================
// Still Warm — Laundry Game
// Flow:
// Home -> click laundromat -> order modal -> OK -> Folding scene
// Fold items -> Print ticket -> Pickup scene
// ===============================

const home = document.getElementById("home");
const topbar = document.getElementById("topbar");

const homeArt = document.getElementById("homeArt");

const foldingScene = document.getElementById("foldingScene");
const pickupScene = document.getElementById("pickupScene");

const homeBtn = document.getElementById("homeBtn");
const newCustomerBtn = document.getElementById("newCustomerBtn");
const viewOrderBtn = document.getElementById("viewOrderBtn");

const flowersCountEl = document.getElementById("flowersCount");

const orderModalBackdrop = document.getElementById("orderModalBackdrop");
const closeOrderModal = document.getElementById("closeOrderModal");
const orderOkBtn = document.getElementById("orderOkBtn");

const customerAvatar = document.getElementById("customerAvatar");
const customerName = document.getElementById("customerName");
const orderList = document.getElementById("orderList");

const basketStage = document.getElementById("basketStage");
const clothesLayer = document.getElementById("clothesLayer");

const tableStage = document.getElementById("tableStage");
const dropZone = document.getElementById("dropZone");
const tableItems = document.getElementById("tableItems");

const printTicketBtn = document.getElementById("printTicketBtn");
const printHint = document.getElementById("printHint");

const ticketBox = document.getElementById("ticketBox");
const ticketInput = document.getElementById("ticketInput");
const deliverBtn = document.getElementById("deliverBtn");
const deliverHint = document.getElementById("deliverHint");

const toast = document.getElementById("toast");

// ---------- Game data ----------
const customers = [
  { name: "Soft Customer", avatar: "assets/avatar1.png" },
  { name: "Blush Customer", avatar: "assets/avatar2.png" },
];

const clothingCatalog = [
  { key: "sweater", label: "sweater", img: "assets/sweater.png" },
  { key: "cami", label: "cami", img: "assets/cami.png" },
  { key: "skirt", label: "skirt", img: "assets/skirt.png" },
  { key: "jeans", label: "jeans", img: "assets/jeans.png" },
  { key: "shirt", label: "shirt", img: "assets/shirt.png" },
  { key: "socks", label: "socks", img: "assets/socks.png" },
];

let flowers = 0;

let currentCustomer = null;
let currentOrder = null; // { sweater:2, cami:1, ... }
let placedCounts = null; // counts placed correctly
let activeTicket = null;
let pileIndex = 0; // keeps placements centered & slightly varied


let inFolding = false;
let inPickup = false;

// ---------- Utils ----------
function randInt(min, max){
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom(arr){
  return arr[Math.floor(Math.random() * arr.length)];
}

function showToast(msg){
  toast.textContent = msg;
  toast.classList.remove("hidden");
  setTimeout(()=> toast.classList.add("hidden"), 1700);
}

function setFlowers(val){
  flowers = val;
  flowersCountEl.textContent = String(flowers);
}

function showTopbar(show){
  topbar.classList.toggle("hidden", !show);
}

function showHome(){
  inFolding = false;
  inPickup = false;

  showTopbar(false);
  foldingScene.classList.add("hidden");
  pickupScene.classList.add("hidden");
  home.classList.remove("hidden");

  closeOrderModalNow();
}

function showFolding(){
  inFolding = true;
  inPickup = false;

  showTopbar(true);
  home.classList.add("hidden");
  pickupScene.classList.add("hidden");
  foldingScene.classList.remove("hidden");

  // reset folding UI
  resetFoldingUI();
}

function showPickup(){
  inFolding = false;
  inPickup = true;

  showTopbar(true);
  home.classList.add("hidden");
  foldingScene.classList.add("hidden");
  pickupScene.classList.remove("hidden");

  ticketInput.value = "";
  deliverHint.textContent = "deliver the correct order ♡";
}

function prefersReducedMotion(){
  return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}


// ---------- Order generation ----------
function generateOrder(){
  // choose 2-3 item types with small counts for cozy-easy gameplay
  const typesCount = randInt(2, 3);
  const chosen = [...clothingCatalog].sort(()=> Math.random()-0.5).slice(0, typesCount);

  const order = {};
  chosen.forEach(item => {
    order[item.key] = randInt(1, 2);
  });

  return order;
}

function orderToListItems(order){
  // returns array of strings like "2 sweater"
  const lines = [];
  for (const key of Object.keys(order)){
    const qty = order[key];
    const label = clothingCatalog.find(c => c.key === key)?.label || key;
    lines.push(`${qty} ${label}`);
  }
  return lines;
}

function openOrderModal({ introMode = false } = {}){
  if (!currentCustomer || !currentOrder) return;

  customerAvatar.src = currentCustomer.avatar;
  customerName.textContent = currentCustomer.name;

  // list
  orderList.innerHTML = "";
  const lines = orderToListItems(currentOrder);
  lines.forEach(line => {
    const li = document.createElement("li");
    li.textContent = line;
    orderList.appendChild(li);
  });

  // If it's intro, the OK button is important.
  orderOkBtn.textContent = introMode ? "ok, i got it ♡" : "back to folding ♡";

  orderModalBackdrop.classList.remove("hidden");
}

function closeOrderModalNow(){
  orderModalBackdrop.classList.add("hidden");
}

// ---------- Folding UI ----------
function resetFoldingUI(){
  // clear any clothes
  clothesLayer.innerHTML = "";
  tableItems.innerHTML = "";
  pileIndex = 0;


  placedCounts = {};
  Object.keys(currentOrder || {}).forEach(k => placedCounts[k] = 0);

  printTicketBtn.disabled = true;
  printHint.textContent = "complete the order to print ♡";

  // spawn clothes into basket
  spawnBasketClothes();
}

function spawnBasketClothes(){
  if (!currentOrder) return;

  const basketRect = basketStage.getBoundingClientRect();

  // Build pool of clothes keys based on order + some extras clutter
  const pool = [];

  // required items
  for (const key of Object.keys(currentOrder)){
    for (let i=0; i<currentOrder[key]; i++){
      pool.push({ key, required: true });
    }
  }

  // clutter: 3-5 random extras
  const extras = randInt(3, 5);
  for (let i=0; i<extras; i++){
    const extraItem = pickRandom(clothingCatalog);
    pool.push({ key: extraItem.key, required: false });
  }

  // shuffle
  pool.sort(()=> Math.random()-0.5);

  // Place them roughly inside basket area (upper-middle region)
  pool.forEach((entry, idx) => {
    const meta = clothingCatalog.find(c => c.key === entry.key);
    const img = document.createElement("img");
    img.src = meta.img;
    img.alt = meta.label;
    img.className = "cloth";
    img.dataset.key = entry.key;
    img.dataset.required = entry.required ? "1" : "0";

    // position within basketStage
    // we bias positions to the basket "mouth" area
    const x = randInt(40, Math.max(60, basketRect.width - 120));
    const y = randInt(30, Math.max(50, basketRect.height - 160));
    img.style.left = `${x}px`;
    img.style.top = `${y}px`;
    img.style.transform = `rotate(${randInt(-14, 14)}deg)`;

    makeClickableToPlace(img);


    clothesLayer.appendChild(img);
  });
}

// click clothes system
function makeClickableToPlace(el){
  el.addEventListener("click", () => {
    if (el.classList.contains("isPlaced")) return;
    flyToTable(el);
  });
}

function flyToTable(el){
  // Create a “flying” clone positioned in the viewport
  const from = el.getBoundingClientRect();
  const targetArea = tableItems.getBoundingClientRect();

  const flyer = el.cloneNode(true);
  flyer.classList.add("isFlying");
  flyer.style.position = "fixed";
  flyer.style.left = `${from.left}px`;
  flyer.style.top = `${from.top}px`;
  flyer.style.width = `${from.width}px`;
  flyer.style.height = "auto";
  flyer.style.zIndex = "9999";
  flyer.style.pointerEvents = "none";
  flyer.style.transform = `rotate(${randInt(-10,10)}deg) scale(1)`;
  flyer.style.transition = prefersReducedMotion()
    ? "none"
    : "transform 280ms ease, left 280ms ease, top 280ms ease, opacity 280ms ease";

  document.body.appendChild(flyer);

  // ✅ LAND IN THE CENTER OF THE TABLETOP (dropZone), not random
  const dz = dropZone.getBoundingClientRect();

  // ✅ tabletop sweet spot: higher + narrower inside dropZone
  const landing = {
    left:   dz.left + dz.width * 0.14,
    right:  dz.right - dz.width * 0.14,
    top:    dz.top + dz.height * 0.01,
    bottom: dz.top + dz.height * 0.05
  };

  // center of that tabletop sweet spot
  const centerX = (landing.left + landing.right) / 2;
  const centerY = (landing.top + landing.bottom) / 2;

  // cute pile offsets
  const step = 8;
  const dx = ((pileIndex % 5) - 2) * step + randInt(-4, 4);
  const dy = (Math.floor(pileIndex / 5) % 3 - 1) * step + randInt(-4, 4);

  // land centered on the item itself
  let toX = centerX - from.width / 2 + dx;
  let toY = centerY - from.height / 2 + dy;

  // clamp to stay inside the tabletop sweet spot
  const pad = 10;
  toX = Math.max(landing.left + pad, Math.min(landing.right - from.width - pad, toX));
  toY = Math.max(landing.top + pad, Math.min(landing.bottom - from.height - pad, toY));

  pileIndex++;



  // Start animation on next frame
  requestAnimationFrame(() => {
    flyer.style.left = `${toX}px`;
    flyer.style.top = `${toY}px`;
    flyer.style.transform = `rotate(${randInt(-8,8)}deg) scale(0.98)`;
    flyer.style.opacity = "0.98";
  });

  // When animation ends, place a clone inside the tableItems layer
  const finish = () => {
    flyer.removeEventListener("transitionend", finish);

    // Snap into table layer (relative placement)
    const snap = document.createElement("img");
    snap.src = el.src;
    snap.alt = el.alt;
    snap.style.position = "absolute";
    snap.style.width = "72px";
    snap.style.height = "auto";
    snap.style.filter = "drop-shadow(0 10px 16px rgba(40,25,35,0.12))";
    snap.style.transform = `rotate(${randInt(-8,8)}deg)`;

    // convert landing viewport coords to tableItems coords
    const tableRect = tableItems.getBoundingClientRect();
    snap.style.left = `${toX - tableRect.left}px`;
    snap.style.top = `${toY - tableRect.top}px`;

    tableItems.appendChild(snap);

    // Remove original from basket
    el.remove();
    flyer.remove();

    // Update completion logic
    const itemKey = el.dataset.key;

    if (currentOrder[itemKey] !== undefined){
      placedCounts[itemKey] = Math.min(
        currentOrder[itemKey],
        (placedCounts[itemKey] || 0) + 1
      );
      showToast("folded ♡");
    } else {
      showToast("extra item… still cute ♡");
    }

    updatePrintAvailability();
  };

  if (prefersReducedMotion()){
    finish();
  } else {
    flyer.addEventListener("transitionend", finish, { once: true });
  }
}


function placeOnTable(el){
  // mark placed
  el.classList.add("isPlaced");

  // clone image into the tableItems layer (so it looks "snapped" on table)
  const clone = document.createElement("img");
  clone.src = el.src;
  clone.alt = el.alt;
  clone.style.position = "absolute";
  clone.style.width = "78px";
  clone.style.height = "auto";
  clone.style.filter = "drop-shadow(0 10px 16px rgba(40,25,35,0.12))";
  clone.style.transform = `rotate(${randInt(-6, 6)}deg)`;

  // ✅ CENTER PILE placement (safe tabletop area)
  const areaRect = tableItems.getBoundingClientRect();

  const centerX = areaRect.width / 2;
  const centerY = areaRect.height / 2;

  // small cute offsets so it stacks like a pile
  const spread = 26;            // how far items can drift from the center
  const step = 6;               // each item nudges a little differently
  const dx = ((pileIndex % 5) - 2) * step + randInt(-6, 6);
  const dy = (Math.floor(pileIndex / 5) % 3 - 1) * step + randInt(-6, 6);

  // place based on center minus half item size
  const left = Math.max(8, Math.min(areaRect.width - 86, centerX - 39 + dx));
  const top  = Math.max(8, Math.min(areaRect.height - 110, centerY - 55 + dy));

  clone.style.left = `${left}px`;
  clone.style.top = `${top}px`;

  pileIndex++;
  tableItems.appendChild(clone);

  // Remove original from basket so it feels moved
  const itemKey = el.dataset.key;
  el.remove();

  // Update completion
  if (currentOrder[itemKey] !== undefined){
    placedCounts[itemKey] = Math.min(currentOrder[itemKey], (placedCounts[itemKey] || 0) + 1);
    showToast("folded ♡");
  } else {
    showToast("extra item… still cute ♡");
  }

  updatePrintAvailability();
}


function updatePrintAvailability(){
  if (!currentOrder) return;

  const allComplete = Object.keys(currentOrder).every(k => (placedCounts[k] || 0) >= currentOrder[k]);

  if (allComplete){
    printTicketBtn.disabled = false;
    printHint.textContent = "ready to print ♡";
  } else {
    printTicketBtn.disabled = true;
    printHint.textContent = "complete the order to print ♡";
  }
}

// ---------- Ticket / Pickup ----------
function makeTicketNumber(){
  // cute 4-digit ticket
  return String(randInt(1000, 9999));
}

function printTicket(){
  activeTicket = makeTicketNumber();
  ticketBox.textContent = activeTicket;

  // reward
  setFlowers(flowers + 1);
  showToast("+1 flower ♡");

  showPickup();
}

function deliverOrder(){
  const val = (ticketInput.value || "").trim();
  if (!val){
    deliverHint.textContent = "enter your ticket number ♡";
    return;
  }

  if (val === activeTicket){
    deliverHint.textContent = "delivered… still warm ♡";
    showToast("pickup complete ♡");

    // after success, new customer
    setTimeout(() => {
      startNewCustomer();
    }, 800);
  } else {
    deliverHint.textContent = "not that ticket… try again ♡";
    showToast("oops ♡");
  }
}

// ---------- Game flow ----------
function startNewCustomer(){
  currentCustomer = pickRandom(customers);
  currentOrder = generateOrder();

  // show folding scene & intro modal
  showFolding();
  openOrderModal({ introMode: true });
}

// ---------- Events ----------
homeArt.addEventListener("click", () => {
  // Enter laundromat: create a customer and show order modal
  showFolding();
  // if first time, make sure we have a customer
  if (!currentCustomer || !currentOrder){
    currentCustomer = pickRandom(customers);
    currentOrder = generateOrder();
  }
  resetFoldingUI();
  openOrderModal({ introMode: true });
});

homeBtn.addEventListener("click", showHome);

newCustomerBtn.addEventListener("click", () => {
  startNewCustomer();
});

viewOrderBtn.addEventListener("click", () => {
  openOrderModal({ introMode: false });
});

closeOrderModal.addEventListener("click", closeOrderModalNow);

orderOkBtn.addEventListener("click", closeOrderModalNow);

// Print ticket
printTicketBtn.addEventListener("click", () => {
  if (printTicketBtn.disabled) return;
  printTicket();
});

// deliver
deliverBtn.addEventListener("click", deliverOrder);
ticketInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") deliverOrder();
});

// close modal if click outside
orderModalBackdrop.addEventListener("click", (e) => {
  if (e.target === orderModalBackdrop) closeOrderModalNow();
});

// Start on home
showHome();
setFlowers(0);
