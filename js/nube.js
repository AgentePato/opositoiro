// Cuenta de Google: guarda el progreso en Firestore y lo une al de este navegador.
import { FIREBASE } from "./config-nube.js";
import { guardar, leer } from "./datos.js";
import { e, escuchar, ponerProgreso } from "./estado.js";
import { nuevaPartida, normalizarPartida } from "./juego.js";
import { decidir, unir } from "./fusion.js";

const SDK = "https://www.gstatic.com/firebasejs/13.5.1/";
const ESPERA_SUBIDA = 5000;
const ESPERA_BAJADA = 60000;

export const hayCuentas = FIREBASE !== null;
export const nube = { usuario: null, estado: "fuera", ultima: 0 }; // fuera, sincronizando, al-dia, error
let sdk = null;
let avisarCambio = () => {};
let cambios = 0;
let enCurso = null;
let reloj = 0;

const vinculo = () => leer("vinculo", null);
const progresoLocal = () => ({ vida: leer("vida", 0), partida: e.partida ?? nuevaPartida(), historial: e.historial ?? {} });
const poner = (estado) => { nube.estado = estado; avisarCambio(false); };

// El código de Google solo se descarga si hay sesión o se abre la pantalla de la cuenta.
export function preparar() {
  sdk ??= (async () => {
    const [app, auth, fs] = await Promise.all(["app", "auth", "firestore-lite"].map((m) => import(`${SDK}firebase-${m}.js`)));
    const a = app.initializeApp(FIREBASE);
    const s = { auth, fs, sesion: auth.getAuth(a), base: fs.getFirestore(a) };
    s.sesion.languageCode = "es";
    await s.sesion.authStateReady();
    auth.onAuthStateChanged(s.sesion, (u) => {
      nube.usuario = u && { uid: u.uid, nombre: u.displayName, correo: u.email };
      guardar("conectada", !!u);
      if (u) sincronizar();
      else poner("fuera");
    });
    return s;
  })().catch((error) => {
    sdk = null; // se puede volver a intentar
    throw error;
  });
  return sdk;
}

export async function entrar() {
  const s = await preparar();
  const proveedor = new s.auth.GoogleAuthProvider();
  proveedor.setCustomParameters({ prompt: "select_account" });
  await s.auth.signInWithPopup(s.sesion, proveedor);
}

export async function salir() {
  const s = await preparar();
  if (vinculo()?.sucio && !(await sincronizar())) return false;
  await s.auth.signOut(s.sesion);
  return true;
}

export async function borrarCuenta() {
  const s = await preparar();
  const u = s.sesion.currentUser;
  // Google exige haber entrado hace poco. Se pide antes de borrar nada.
  await s.auth.reauthenticateWithPopup(u, new s.auth.GoogleAuthProvider());
  clearTimeout(reloj);
  await enCurso;
  await s.fs.deleteDoc(s.fs.doc(s.base, "progreso", u.uid));
  await s.auth.deleteUser(u);
  guardar("vinculo", null);
}

export function sincronizar() {
  clearTimeout(reloj);
  enCurso ??= pasada().finally(() => (enCurso = null));
  return enCurso;
}

async function pasada() {
  const uid = nube.usuario?.uid;
  if (!uid) return false;
  poner("sincronizando");
  try {
    const s = await sdk;
    const ref = s.fs.doc(s.base, "progreso", uid);
    const marca = cambios;
    const local = structuredClone(progresoLocal());
    const antes = vinculo();
    const hecho = await s.fs.runTransaction(s.base, async (t) => {
      const d = (await t.get(ref)).data();
      const remoto = d ? { rev: d.rev, vida: d.vida, ...JSON.parse(d.datos) } : null;
      if (remoto) remoto.partida = normalizarPartida(remoto.partida);
      const r = decidir(local, antes, uid, remoto);
      let rev = remoto?.rev ?? 0;
      if (r.subir) t.set(ref, { rev: ++rev, vida: r.progreso.vida, datos: JSON.stringify({ partida: r.progreso.partida, historial: r.progreso.historial }) });
      return { progreso: r.progreso ?? { vida: 0, partida: nuevaPartida(), historial: {} }, rev };
    });
    if (nube.usuario?.uid !== uid) return false;
    if (leer("vida", 0) !== local.vida) return false; // se ha borrado todo mientras tanto: vale lo de aquí
    const sucio = cambios !== marca; // se ha respondido algo mientras tanto
    const ajeno = hecho.progreso !== local;
    if (ajeno) {
      const p = sucio && (!antes || antes.uid === uid) ? unir(progresoLocal(), hecho.progreso) : hecho.progreso;
      guardar("vida", p.vida);
      ponerProgreso(p.partida, p.historial);
    }
    guardar("vinculo", { uid, rev: hecho.rev, sucio });
    nube.ultima = Date.now();
    nube.estado = "al-dia";
    if (sucio) programar();
    avisarCambio(ajeno);
    return true;
  } catch (error) {
    console.warn("No se ha podido sincronizar", error);
    poner("error");
    return false;
  }
}

function programar() {
  clearTimeout(reloj);
  reloj = setTimeout(sincronizar, ESPERA_SUBIDA);
}

// alCambiar(true) si ha llegado progreso de otro dispositivo; alCambiar(false) si solo cambia el estado.
export function iniciarNube(alCambiar) {
  if (!hayCuentas) return;
  avisarCambio = alCambiar;
  escuchar(() => {
    cambios++;
    const v = vinculo();
    if (v && !v.sucio) guardar("vinculo", { ...v, sucio: true });
    if (nube.usuario) programar();
  });
  document.addEventListener("visibilitychange", () => {
    if (!nube.usuario) return;
    if (document.hidden ? vinculo()?.sucio : Date.now() - nube.ultima > ESPERA_BAJADA) sincronizar();
  });
  window.addEventListener("online", () => nube.usuario && sincronizar());
  if (leer("conectada", false)) preparar().catch(() => poner("error"));
}
