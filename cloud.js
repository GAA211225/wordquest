// Cuentas y sincronización (Firebase Auth + Firestore). Opcional y "offline-first":
// la app siempre guarda primero en el dispositivo; la nube es una copia.
(function () {
  const cfg = window.FIREBASE_CONFIG, V = '10.12.2';
  let auth = null, db = null, user = null, loaded = false, loading = null, timer = null, busy = false;
  const toast = m => window.toast && window.toast(m);
  const redraw = () => { if (window.wq && wq.view() === 'profile') window.render(); };

  function script(src) {
    return new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s);
    });
  }
  function load() {
    if (loaded) return Promise.resolve();
    if (loading) return loading;
    const b = `https://www.gstatic.com/firebasejs/${V}/firebase-`;
    loading = script(b + 'app-compat.js').then(() => script(b + 'auth-compat.js'))
      .then(() => script(b + 'firestore-compat.js')).then(() => {
        firebase.initializeApp(cfg);
        auth = firebase.auth(); db = firebase.firestore(); loaded = true;
        auth.onAuthStateChanged(u => { user = u; if (u) sync(); redraw(); });
      }).catch(() => { loading = null; });
    return loading;
  }

  const ref = () => db.collection('wordquest_users').doc(user.uid);
  // Qué cuenta usó este dispositivo por última vez.
  const LINK = 'wordquest_uid';
  const linked = () => { try { return localStorage.getItem(LINK); } catch (e) { return null; } };
  const link = id => { try { localStorage.setItem(LINK, id); } catch (e) { } };
  // Primera vez con esta cuenta en el dispositivo: la fecha no sirve para comparar, porque
  // elegir carrera ya cuenta como cambio. Se conserva el avance con más XP (nunca baja);
  // si el dispositivo era de otra cuenta, manda la nube.
  // Después gana la copia más reciente (por fecha de último cambio).
  async function sync() {
    if (!user || busy) return;
    busy = true;
    try {
      const id = user.uid, snap = await ref().get(), local = wq.get(), prev = linked();
      if (snap.exists && prev !== id) {
        const cloudData = JSON.parse(snap.data().data);
        if (prev || (cloudData.xp || 0) >= (local.xp || 0)) {
          wq.set(cloudData); toast('☁️ Progreso recuperado');
        } else {
          local.updated = Date.now(); wq.set(local);
          await ref().set({ data: JSON.stringify(local), updated: local.updated });
        }
        link(id); busy = false; return;
      }
      if (snap.exists && snap.data().updated > (local.updated || 0)) {
        wq.set(JSON.parse(snap.data().data)); toast('☁️ Progreso recuperado');
      } else if (!snap.exists || snap.data().updated < local.updated) {
        await ref().set({ data: JSON.stringify(local), updated: local.updated });
      }
      link(id);
    } catch (e) { /* sin red: se reintenta después */ }
    busy = false;
  }
  function touch() {            // se llama en cada save()
    if (!user) return;
    clearTimeout(timer);
    timer = setTimeout(() => navigator.onLine && sync(), 2500);
  }

  const MSG = {
    'auth/invalid-credential': 'Correo o contraseña incorrectos',
    'auth/wrong-password': 'Correo o contraseña incorrectos',
    'auth/user-not-found': 'Ese correo no tiene cuenta. Usa "Crear cuenta"',
    'auth/email-already-in-use': 'Ese correo ya tiene cuenta. Usa "Entrar"',
    'auth/weak-password': 'La contraseña necesita 6 caracteres o más',
    'auth/invalid-email': 'Escribe un correo válido',
    'auth/popup-closed-by-user': 'Inicio cancelado',
    'auth/network-request-failed': 'Sin internet. Intenta de nuevo con conexión'
  };
  const fail = e => toast(MSG[e.code] || 'No se pudo: ' + (e.code || 'error'));
  const val = id => (document.getElementById(id) || {}).value || '';

  window.cloud = {
    init() { if (cfg && navigator.onLine) load(); },
    touch,
    async google() {
      await load(); if (!auth) return toast('Necesitas internet');
      try { await auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()); } catch (e) { fail(e); }
    },
    async email(create) {
      await load(); if (!auth) return toast('Necesitas internet');
      const m = val('ce').trim(), p = val('cp');
      try { await (create ? auth.createUserWithEmailAndPassword(m, p) : auth.signInWithEmailAndPassword(m, p)); }
      catch (e) { fail(e); }
    },
    async out() { if (auth) { await auth.signOut(); toast('Sesión cerrada'); } },
    accountHTML() {
      const card = b => `<div class="card"><h3 style="margin-bottom:8px">☁️ Mi cuenta</h3>${b}</div>`;
      if (!cfg) return card('<p class="mute" style="margin:0">Guardar tu progreso en la nube y usarlo en varios dispositivos: próximamente. Mientras tanto, todo se guarda en este dispositivo.</p>');
      if (user) return card(`<p style="margin:0 0 10px">Conectado como <b>${user.email}</b><br><span class="mute">Tu progreso se guarda solo en la nube.</span></p>
        <button class="btn sec" onclick="cloud.out()">Cerrar sesión</button>`);
      if (!loaded) { this.init(); return card('<p class="mute" style="margin:0">Conéctate a internet para iniciar sesión. Mientras tanto, tu progreso se guarda en este dispositivo.</p>'); }
      return card(`<p class="mute" style="margin:0 0 10px">Opcional: crea una cuenta para no perder tu progreso y usarlo en otro dispositivo.</p>
        <button class="btn" onclick="cloud.google()">Continuar con Google</button>
        <p class="center mute" style="margin:10px 0">o con correo</p>
        <input id="ce" type="email" placeholder="Correo" autocomplete="email">
        <input id="cp" type="password" placeholder="Contraseña (6+ caracteres)" autocomplete="current-password">
        <div class="grid"><button class="btn sec" onclick="cloud.email(false)">Entrar</button><button class="btn sec" onclick="cloud.email(true)">Crear cuenta</button></div>`);
    }
  };
  addEventListener('online', () => { if (cfg) { load().then(sync); } });
})();
