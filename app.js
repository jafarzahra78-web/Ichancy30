var user = null;
var pts = Number(localStorage.getItem('ich_pts') || 1000);
var bet = 10;
var curCat = 'all';
var authMode = 'login';

var GAMES = [
  { id: 'tree', name: 'Golden Tree', cat: 'slots', badge: 'حصري', emoji: '🌳' },
  { id: 'crash', name: 'Aviator Crash', cat: 'crash', badge: 'LIVE', emoji: '🚀' },
  { id: 'mines', name: 'Mines', cat: 'crash', badge: 'LIVE', emoji: '💎' },
  { id: 'slot', name: 'Royal Slot', cat: 'slots', badge: '777', emoji: '🎰' }
];

function fmt(n) {
  return Number(n || 0).toLocaleString('en-US');
}

function showToast(msg) {
  var t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(showToast._tm);
  showToast._tm = setTimeout(function () { t.classList.remove('show'); }, 2200);
}

function upd() {
  pts = Math.max(0, Math.floor(pts));
  localStorage.setItem('ich_pts', String(pts));
  var bal = document.getElementById('balVal');
  if (bal) bal.textContent = fmt(pts);
  ['betCrash', 'betSlot', 'betMines'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.textContent = bet;
  });
  if (typeof window.onTreeWalletSync === 'function') {
    window.onTreeWalletSync(pts, bet);
  }
}

function syncUser() {
  var gc = document.getElementById('guestControls');
  var uc = document.getElementById('userControls');
  if (user) {
    if (gc) gc.classList.add('hide');
    if (uc) uc.classList.add('show');
  } else {
    if (gc) gc.classList.remove('hide');
    if (uc) uc.classList.remove('show');
  }
  upd();
}

function openDrawer() {
  document.getElementById('drawerBackdrop').classList.add('show');
  document.getElementById('drawer').classList.add('show');
}

function closeDrawer() {
  document.getElementById('drawerBackdrop').classList.remove('show');
  document.getElementById('drawer').classList.remove('show');
}

function openAuth(mode) {
  authMode = mode || 'login';
  var title = document.getElementById('authTitle');
  var fields = document.getElementById('authFields');
  if (mode === 'wallet') {
    title.textContent = 'شحن المحفظة';
    fields.innerHTML = '<input class="modal-input" id="walletAmt" type="number" value="1000" min="50">';
  } else if (mode === 'promo') {
    title.textContent = 'كود هدية';
    fields.innerHTML = '<input class="modal-input" id="promoCode" type="text" placeholder="TREE100">';
  } else {
    title.textContent = mode === 'register' ? 'إنشاء حساب' : 'تسجيل الدخول';
    fields.innerHTML =
      '<input class="modal-input" id="authUser" type="text" placeholder="اسم المستخدم">' +
      '<input class="modal-input" id="authPass" type="password" placeholder="كلمة المرور">';
  }
  document.getElementById('authModal').classList.add('show');
}

function closeAuth() {
  document.getElementById('authModal').classList.remove('show');
}

function submitAuth() {
  if (authMode === 'wallet') {
    var v = Math.max(0, parseInt(document.getElementById('walletAmt').value, 10) || 0);
    pts += v;
    upd();
    closeAuth();
    showToast('تمت إضافة ' + fmt(v) + ' نقطة');
    return;
  }
  if (authMode === 'promo') {
    var code = (document.getElementById('promoCode').value || '').trim();
    if (!code) return showToast('أدخل الكود أولاً');
    pts += 500;
    upd();
    closeAuth();
    showToast('تم تفعيل الكود +500');
    return;
  }
  var u = (document.getElementById('authUser').value || '').trim() || 'Player';
  user = u;
  syncUser();
  closeAuth();
  showToast('مرحباً ' + u);
}

function logout() {
  user = null;
  syncUser();
  showToast('تم تسجيل الخروج');
}

function setCat(cat, el) {
  curCat = cat;
  document.querySelectorAll('.cat-item').forEach(function (b) { b.classList.remove('active'); });
  if (el) el.classList.add('active');
  renderGames();
}

function renderGames() {
  var grid = document.getElementById('gamesGrid');
  if (!grid) return;
  var q = (document.getElementById('searchInput').value || '').trim().toLowerCase();
  var list = GAMES.filter(function (g) {
    if (curCat !== 'all' && g.cat !== curCat) return false;
    if (q && g.name.toLowerCase().indexOf(q) === -1) return false;
    return true;
  });
  grid.innerHTML = list.map(function (g) {
    return (
      '<div class="game-card" onclick="openGame(\'' + g.id + '\')">' +
        '<div class="game-badge">' + g.badge + '</div>' +
        '<div class="game-emoji">' + g.emoji + '</div>' +
        '<div class="game-title">' + g.name + '</div>' +
      '</div>'
    );
  }).join('');
}

function showView(id) {
  document.querySelectorAll('.view').forEach(function (v) { v.classList.remove('active'); });
  var target = document.getElementById(id);
  if (target) target.classList.add('active');
  window.scrollTo(0, 0);
}

function goHome() {
  if (typeof window.stopTreeAuto === 'function') window.stopTreeAuto();
  showView('v-home');
}

function openGame(id) {
  if (id === 'tree') {
    showView('v-tree');
    if (typeof window.mountTreeGame === 'function') window.mountTreeGame();
    return;
  }
  if (id === 'crash') { showView('v-crash'); drawC(1, false); return; }
  if (id === 'mines') { showView('v-mines'); initMinesBoard(); return; }
  showView('v-slot');
  initSlotBoard();
}

function chgBet(d) {
  bet = Math.max(5, Math.min(500, bet + d));
  upd();
}

// SLOT
var SLOT_SYMS = ['🍒', '🍋', '🍊', '💎', '👑'];
function initSlotBoard() {
  var g = document.getElementById('slotGrid');
  if (!g) return;
  var html = '';
  for (var i = 0; i < 15; i++) {
    html += '<div class="s-cell">' + SLOT_SYMS[i % SLOT_SYMS.length] + '</div>';
  }
  g.innerHTML = html;
}
function spinSlot() {
  if (pts < bet) return showToast('الرصيد غير كافٍ');
  pts -= bet; upd();
  var cells = document.querySelectorAll('#slotGrid .s-cell');
  var ticks = 0;
  var iv = setInterval(function () {
    cells.forEach(function (c) {
      c.classList.remove('win');
      c.textContent = SLOT_SYMS[Math.floor(Math.random() * SLOT_SYMS.length)];
    });
    ticks++;
    if (ticks >= 8) {
      clearInterval(iv);
      var first = cells[0] ? cells[0].textContent : '';
      var match = 0;
      for (var i = 0; i < 5; i++) if (cells[i] && cells[i].textContent === first) match++;
      var st = document.getElementById('slotStat');
      if (match >= 3) {
        var win = bet * match * 2;
        pts += win; upd();
        for (var j = 0; j < match; j++) cells[j].classList.add('win');
        st.textContent = 'ربحت ' + win + '!';
      } else {
        st.textContent = 'حاول مرة أخرى';
      }
    }
  }, 70);
}

// MINES
var mineBombs = [], mineActive = false, mineMult = 1;
function initMinesBoard() {
  var g = document.getElementById('mGrid');
  if (!g) return;
  var html = '';
  for (var i = 0; i < 25; i++) {
    html += '<button class="m-tile" onclick="pickMine(' + i + ',this)">?</button>';
  }
  g.innerHTML = html;
  mineActive = false;
  document.getElementById('mCashBtn').style.display = 'none';
}
function startMines() {
  if (pts < bet) return showToast('الرصيد غير كافٍ');
  pts -= bet; upd();
  initMinesBoard();
  mineBombs = [];
  while (mineBombs.length < 4) {
    var r = Math.floor(Math.random() * 25);
    if (mineBombs.indexOf(r) === -1) mineBombs.push(r);
  }
  mineMult = 1; mineActive = true;
  document.getElementById('mCashBtn').style.display = 'block';
  document.getElementById('mStat').textContent = 'اختر مربعاً';
}
function pickMine(idx, el) {
  if (!mineActive || el.dataset.done) return;
  el.dataset.done = '1';
  if (mineBombs.indexOf(idx) !== -1) {
    el.classList.add('bomb'); el.textContent = '💣';
    mineActive = false;
    document.getElementById('mCashBtn').style.display = 'none';
    document.getElementById('mStat').textContent = 'لغم! خسرت الجولة';
  } else {
    el.classList.add('gem'); el.textContent = '💎';
    mineMult = +(mineMult * 1.25).toFixed(2);
    document.getElementById('mStat').textContent = 'المضاعف: ' + mineMult + 'x';
  }
}
function cashMines() {
  if (!mineActive) return;
  var win = Math.floor(bet * mineMult);
  pts += win; upd();
  mineActive = false;
  document.getElementById('mCashBtn').style.display = 'none';
  document.getElementById('mStat').textContent = 'سحبت ' + win + '!';
}

// CRASH
var cRun = false, cMult = 1, cTarget = 1, cInt = null;
function drawC(m, boom) {
  var cv = document.getElementById('cCanvas');
  if (!cv) return;
  var ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = boom ? '#ef4444' : '#38bdf8';
  ctx.font = 'bold 38px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(m.toFixed(2) + 'x', cv.width / 2, cv.height / 2 + 12);
}
function runCrash() {
  var btn = document.getElementById('cBtn');
  var st = document.getElementById('cStat');
  if (!cRun) {
    if (pts < bet) return showToast('الرصيد غير كافٍ');
    pts -= bet; upd();
    cRun = true; cMult = 1;
    cTarget = 1.15 + Math.random() * 3.5;
    btn.textContent = 'سحب 💰';
    st.textContent = 'في الجو...';
    cInt = setInterval(function () {
      cMult += 0.05;
      if (cMult >= cTarget) {
        clearInterval(cInt); cRun = false; drawC(cTarget, true);
        st.textContent = 'انفجرت عند ' + cTarget.toFixed(2) + 'x';
        btn.textContent = 'إقلاع 🚀';
      } else drawC(cMult, false);
    }, 80);
  } else {
    clearInterval(cInt); cRun = false;
    var win = Math.floor(bet * cMult);
    pts += win; upd();
    st.textContent = 'ربحت ' + win + '!';
    btn.textContent = 'إقلاع 🚀';
  }
}

renderGames();
syncUser();
