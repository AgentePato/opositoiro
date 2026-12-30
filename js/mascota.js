// Dibujo de la mascota en SVG por capas: lugar, cuerpo, ropa y expresión.
// Todo el texto es fijo, no hay datos de la persona, así que se puede insertar como SVG.

const COLORES = {
  patito: { cuerpo: "#ffd84d", ala: "#f7c325", pico: "#f28c28", vientre: "#ffe88f" },
  joven: { cuerpo: "#ffe99c", ala: "#f6cf55", pico: "#f28c28", vientre: "#fff6d6" },
  pato: { cuerpo: "#fbfaf4", ala: "#e2e4dc", pico: "#f39a2b", vientre: "#ffffff" },
};
const LINEA = "#3d3a2c";

const FONDOS = {
  estanque: { agua: "#5bb9b4", onda: "#8ed6d0", detras: () => `
    <rect width="400" height="260" class="cielo"/>
    <g class="de-dia"><circle cx="338" cy="44" r="20" fill="#ffd866"/><path d="M54 58q6-16 24-13 8-14 24-7 16 0 16 14 0 8-10 8H62q-10 0-8-2z" fill="#fff" opacity=".85"/></g>
    <g class="de-noche"><circle cx="338" cy="44" r="18" fill="#f4eecb"/><circle cx="330" cy="39" r="16" class="cielo"/><g fill="#f4eecb"><circle cx="60" cy="40" r="1.6"/><circle cx="110" cy="70" r="1.3"/><circle cx="215" cy="26" r="1.5"/><circle cx="286" cy="78" r="1.3"/><circle cx="24" cy="90" r="1.3"/></g></g>
    <path d="M0 176q60-34 130-14t130-4 140 6v40H0z" class="orilla"/>
    ${junco(38, 190, 1)}${junco(56, 194, .8)}${junco(366, 190, 1.05)}${junco(346, 196, .75)}` },
  noche: { agua: "#25507c", onda: "#4c7fb0", detras: () => `
    <rect width="400" height="260" fill="#14233f"/><circle cx="322" cy="50" r="24" fill="#f7efc6"/><circle cx="314" cy="44" r="4" fill="#e3d8a3"/><circle cx="330" cy="58" r="6" fill="#e3d8a3"/>
    <g fill="#f7efc6">${[[30, 30], [70, 62], [104, 24], [150, 46], [212, 20], [260, 66], [286, 24], [376, 92], [20, 100], [356, 18]].map(([x, y], i) => `<path d="M${x} ${y - 5}l1.4 3.6 3.6 1.4-3.6 1.4L${x} ${y + 5}l-1.4-3.6-3.6-1.4 3.6-1.4z"${i % 3 ? "" : ' class="titila"'}/>`).join("")}</g>
    <path d="M0 180q80-40 160-18t240-8v50H0z" fill="#0e1a30"/>` },
  playa: { agua: "#39a9cf", onda: "#9be0ee", detras: () => `
    <rect width="400" height="260" fill="#bfe9f7"/><circle cx="60" cy="52" r="24" fill="#ffd147"/><rect y="150" width="400" height="50" fill="#4fbddb"/>
    <path d="M400 128q-90 14-130 74h130z" fill="#f3dca2"/><path d="M340 160q6-50-4-84" stroke="#9a6a3c" stroke-width="8" fill="none" stroke-linecap="round"/>
    <g fill="#3f9a57"><path d="M336 78q-40-22-60 12 34-14 60-12z"/><path d="M336 78q34-34 62-6-34-6-62 6z"/><path d="M336 78q-22-44-56-32 34 6 56 32z"/><path d="M336 78q10-44 44-44-28 14-44 44z"/></g>` },
  biblioteca: { agua: "#7a5a3a", onda: "#9d7a54", detras: () => `
    <rect width="400" height="260" fill="#efe3cc"/>${[20, 84, 148].map((y, f) => `<rect y="${y + 48}" width="400" height="7" fill="#8a6440"/>${Array.from({ length: 27 }, (_, i) => {
      const alto = 30 + ((i * 7 + f * 5) % 16);
      return `<rect x="${4 + i * 15}" y="${y + 48 - alto}" width="12" height="${alto}" rx="1.5" fill="${["#b8483b", "#2f7d72", "#d99a2b", "#40618f", "#7b8f4b"][(i * 3 + f) % 5]}"/>`;
    }).join("")}`).join("")}` },
  cpd: { agua: "#2b3d44", onda: "#46606a", detras: () => `
    <rect width="400" height="260" fill="#182328"/>${[8, 74, 266, 332].map((x) => `<rect x="${x}" y="24" width="60" height="180" rx="4" fill="#0d1518" stroke="#38505a"/>${Array.from({ length: 11 }, (_, i) => `<rect x="${x + 6}" y="${32 + i * 15}" width="48" height="10" rx="1.5" fill="#223239"/><circle cx="${x + 46}" cy="${37 + i * 15}" r="2" fill="${(i + x) % 4 ? "#4fe08a" : "#ffb648"}"${(i + x) % 3 ? "" : ' class="titila"'}/>`).join("")}`).join("")}` },
};
function junco(x, y, e) {
  return `<g transform="translate(${x} ${y}) scale(${e})"><path d="M0 0q-2-40 2-74M8 4q4-36 14-56M-8 4q-6-30-16-44" stroke="#3f7f4f" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="-3" y="-92" width="10" height="26" rx="5" fill="#8a5a33"/></g>`;
}

/* La cabeza está centrada en (120, 92) con radio 44 y el cuerpo en (120, 160). */
const ROPA = {
  lazo: `<path d="M120 50q-26-22-32-6t6 24q14 0 26-18zM120 50q26-22 32-6t-6 24q-14 0-26-18z" fill="#e4577a" stroke="${LINEA}" stroke-width="2.5"/><circle cx="120" cy="52" r="7" fill="#c93c61" stroke="${LINEA}" stroke-width="2.5"/>`,
  gorra: `<path d="M80 66q2-34 40-34t40 34q-40-12-80 0z" fill="#2f7fd0" stroke="${LINEA}" stroke-width="2.5"/><path d="M92 64q34-12 78 2 10 6 0 8-40-8-78-10z" fill="#1f5f9f" stroke="${LINEA}" stroke-width="2.5"/><circle cx="120" cy="32" r="4" fill="#1f5f9f"/>`,
  lana: `<path d="M78 66q0-42 42-42t42 42z" fill="#d6503f" stroke="${LINEA}" stroke-width="2.5"/><rect x="74" y="58" width="92" height="15" rx="7" fill="#f4ede0" stroke="${LINEA}" stroke-width="2.5"/><circle cx="120" cy="20" r="10" fill="#f4ede0" stroke="${LINEA}" stroke-width="2.5"/>`,
  auriculares: `<path d="M74 92q-4-52 46-52t46 52" fill="none" stroke="#39434a" stroke-width="7"/><rect x="65" y="80" width="17" height="32" rx="8" fill="#ff6f59" stroke="${LINEA}" stroke-width="2.5"/><rect x="158" y="80" width="17" height="32" rx="8" fill="#ff6f59" stroke="${LINEA}" stroke-width="2.5"/>`,
  chef: `<path d="M90 60V42q-18-2-14-18t22-10q8-14 22-8 14-6 22 8 18-6 22 10t-14 18v18z" fill="#fff" stroke="${LINEA}" stroke-width="2.5"/><path d="M90 52q30 8 60 0" stroke="#c9ccc6" stroke-width="2" fill="none"/>`,
  detective: `<path d="M80 64q0-34 40-36 40 2 40 36-40-10-80 0z" fill="#a9825a" stroke="${LINEA}" stroke-width="2.5"/><path d="M80 62q-18 4-20 16 14 0 28-12zM160 62q18 4 20 16-14 0-28-12z" fill="#8b6743" stroke="${LINEA}" stroke-width="2.5"/><path d="M104 30v28M136 30v28M84 46h72" stroke="#8b6743" stroke-width="2.5"/>`,
  mago: `<path d="M84 60L128-6q4 26 28 66z" fill="#33498f" stroke="${LINEA}" stroke-width="2.5"/><ellipse cx="120" cy="61" rx="54" ry="10" fill="#263a78" stroke="${LINEA}" stroke-width="2.5"/><g fill="#ffd866"><path d="M116 34l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><circle cx="132" cy="22" r="2.5"/><circle cx="104" cy="50" r="2"/></g>`,
  birrete: `<path d="M88 50v16q32 12 64 0V50z" fill="#22303a" stroke="${LINEA}" stroke-width="2.5"/><path d="M120 24l64 20-64 20-64-20z" fill="#2f414e" stroke="${LINEA}" stroke-width="2.5"/><path d="M120 44l44 6v24" fill="none" stroke="#f2b632" stroke-width="3.5"/><circle cx="164" cy="76" r="5" fill="#f2b632"/>`,
  corona: `<path d="M84 62l-6-34 22 14 20-24 20 24 22-14-6 34z" fill="#ffc93c" stroke="${LINEA}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="120" cy="50" r="5" fill="#d6405b"/><circle cx="100" cy="53" r="3.5" fill="#3a8fd0"/><circle cx="140" cy="53" r="3.5" fill="#3a8fd0"/>`,
  gafas: `<g fill="#fff" fill-opacity=".35" stroke="${LINEA}" stroke-width="3.5"><circle cx="102" cy="88" r="15"/><circle cx="138" cy="88" r="15"/><path d="M117 86q3-3 6 0" fill="none"/></g>`,
  sol: `<path d="M82 78h34q2 22-16 22T82 78zM124 78h34q0 22-18 22t-16-22z" fill="#1d2730" stroke="${LINEA}" stroke-width="2.5"/><path d="M114 80h12" stroke="#1d2730" stroke-width="5"/><path d="M90 83l8 10M132 83l8 10" stroke="#fff" stroke-width="2.5" opacity=".6"/>`,
  monoculo: `<circle cx="138" cy="88" r="16" fill="#fff" fill-opacity=".3" stroke="#c9962b" stroke-width="4"/><path d="M152 98q14 26 4 48" fill="none" stroke="#c9962b" stroke-width="2"/>`,
  pajarita: `<path d="M120 138l-26-13q-5 13 0 26zM120 138l26-13q5 13 0 26z" fill="#d6405b" stroke="${LINEA}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="120" cy="138" r="6" fill="#ad2c45" stroke="${LINEA}" stroke-width="2"/>`,
  bufanda: `<path d="M140 138l14 38 16-6-14-36z" fill="#b93a4c" stroke="${LINEA}" stroke-width="2.5"/><path d="M80 124q40 20 80 0 8 8 2 18-42 20-84 0-6-10 2-18z" fill="#d84c60" stroke="${LINEA}" stroke-width="2.5"/><path d="M98 132l-3 17M120 136v17M142 132l3 17" stroke="#f6d3d8" stroke-width="5"/>`,
  corbata: `<path d="M110 130h20l-5 12h-10z" fill="#1f5a88" stroke="${LINEA}" stroke-width="2.5"/><path d="M115 142h10l9 32-14 10-14-10z" fill="#2c78b3" stroke="${LINEA}" stroke-width="2.5"/>`,
  acreditacion: `<path d="M88 126q32 34 32 34t32-34" fill="none" stroke="#0b6e5f" stroke-width="5"/><rect x="103" y="156" width="34" height="26" rx="4" fill="#fff" stroke="${LINEA}" stroke-width="2.5"/><rect x="107" y="162" width="9" height="11" fill="#ffd84d"/><path d="M120 164h13M120 170h13M107 178h26" stroke="#0b6e5f" stroke-width="2"/>`,
  flotador: `<path d="M50 172q70 34 140 0 14 8 2 24-72 32-144 0-12-16 2-24z" fill="#ff6b6b" stroke="${LINEA}" stroke-width="2.5"/><g fill="#fff"><path d="M66 180l16 6-2 22-16-6zM112 189h18v22h-18zM158 186l16-6 2 22-16 6z"/></g>`,
  sudadera: `<path d="M64 146q56-26 112 0 10 26 0 46H64q-10-20 0-46z" fill="#3e5a77" stroke="${LINEA}" stroke-width="2.5"/><path d="M92 136q28 24 56 0" fill="none" stroke="#2c435a" stroke-width="7"/><text x="120" y="176" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-weight="700" font-size="19" fill="#ffd84d">{ }</text>`,
};
const DETRAS = { capa: `<path d="M84 124q-52 40-50 84h172q2-44-50-84z" fill="#c43c52" stroke="${LINEA}" stroke-width="2.5"/>` };
const DELANTE = { capa: `<path d="M84 126q36 18 72 0" fill="none" stroke="#c43c52" stroke-width="8"/><circle cx="120" cy="136" r="6" fill="#ffc93c" stroke="${LINEA}" stroke-width="2"/>` };

function cara(humor, sinOjos) {
  const ojo = (x) =>
    humor === "feliz"
      ? `<path d="M${x - 9} 91q9-13 18 0" fill="none" stroke="${LINEA}" stroke-width="4.5" stroke-linecap="round"/>`
      : `<g class="parpadea"><ellipse cx="${x}" cy="88" rx="6.5" ry="8" fill="${LINEA}"/><circle cx="${x + 2}" cy="85" r="2.4" fill="#fff"/></g>${humor === "hambriento" ? `<path d="M${x === 102 ? "93 76l14-4" : "147 76l-14-4"}" stroke="${LINEA}" stroke-width="3" stroke-linecap="round"/>` : ""}`;
  return `${sinOjos ? "" : ojo(102) + ojo(138)}<g fill="#f59a86" opacity=".6"><ellipse cx="86" cy="104" rx="8" ry="5"/><ellipse cx="154" cy="104" rx="8" ry="5"/></g>`;
}
const pico = (humor, color) =>
  humor === "hambriento"
    ? `<path d="M103 109q17-13 34 0-17 9-34 0z" fill="${color}" stroke="${LINEA}" stroke-width="2.5"/>`
    : `${humor === "feliz" ? `<path d="M108 109q12 19 24 0z" fill="#b8433a" stroke="${LINEA}" stroke-width="2.5"/>` : ""}<path d="M100 105q8-11 20-11t20 11q-9 9-20 9t-20-9z" fill="${color}" stroke="${LINEA}" stroke-width="2.5"/><path d="M114 99.5v2M126 99.5v2" stroke="${LINEA}" stroke-width="2" stroke-linecap="round"/>`;

function huevo(grietas) {
  return `<g class="flota"><path d="M120 62c36 0 56 52 56 86s-24 52-56 52-56-18-56-52 20-86 56-86z" fill="#fdf6df" stroke="${LINEA}" stroke-width="3"/><g fill="#a9d6c8"><circle cx="98" cy="118" r="8"/><circle cx="142" cy="106" r="6"/><circle cx="148" cy="150" r="9"/><circle cx="106" cy="160" r="6"/></g>${grietas > 0.35 ? `<path d="M80 132l14-10 12 14 16-15 13 13 14-11" fill="none" stroke="${LINEA}" stroke-width="3" stroke-linejoin="round"/>` : ""}${grietas > 0.7 ? `<path d="M122 121l-6-20 10-12M149 123l12 16" fill="none" stroke="${LINEA}" stroke-width="3"/>` : ""}</g>`;
}

export function dibujarPato({ etapa, humor, puesto = {} }) {
  const c = COLORES[etapa];
  const pieza = (zona) => ROPA[puesto[zona]] ?? "";
  const e = etapa === "patito" ? "translate(120 200) scale(.86) translate(-120 -200)" : "";
  return `<g class="flota"><g transform="${e}">
    ${DETRAS[puesto.cuerpo] ?? ""}
    <path d="M176 160q26-14 30-34 12 30-18 56z" fill="${c.ala}" stroke="${LINEA}" stroke-width="2.5"/>
    <ellipse cx="120" cy="162" rx="66" ry="46" fill="${c.cuerpo}" stroke="${LINEA}" stroke-width="3"/>
    <ellipse cx="120" cy="172" rx="38" ry="30" fill="${c.vientre}"/>
    <g class="ala"><path d="M62 146q-22 18-10 40 24 2 30-26z" fill="${c.ala}" stroke="${LINEA}" stroke-width="2.5"/></g>
    <g class="ala der"><path d="M178 146q22 18 10 40-24 2-30-26z" fill="${c.ala}" stroke="${LINEA}" stroke-width="2.5"/></g>
    <circle cx="120" cy="92" r="46" fill="${c.cuerpo}"/><path d="M80.5 116a46 46 0 1 1 79 0" fill="none" stroke="${LINEA}" stroke-width="3"/>
    ${etapa === "patito" && !puesto.cabeza ? `<path d="M118 47q-10-14-2-22M122 47q2-16 14-18" fill="none" stroke="${LINEA}" stroke-width="3.5" stroke-linecap="round"/>` : ""}
    ${pieza("cuerpo")}${DELANTE[puesto.cuerpo] ?? ""}${cara(humor, puesto.cara === "sol")}${pico(humor, c.pico)}${pieza("cuello")}${pieza("cara")}${pieza("cabeza")}
  </g></g>`;
}

export function escena({ etapa, humor, puesto = {}, grietas = 0, titulo }) {
  const f = FONDOS[puesto.fondo] ?? FONDOS.estanque;
  const propio = puesto.fondo && puesto.fondo !== "estanque";
  const agua = propio ? `fill="${f.agua}"` : 'class="agua"';
  return `<svg class="escena" viewBox="0 0 400 260" preserveAspectRatio="xMidYMax slice" role="img" aria-label="${titulo}">
    ${f.detras()}
    <g transform="translate(80 8)">${etapa === "huevo" ? huevo(grietas) : dibujarPato({ etapa, humor, puesto })}</g>
    <path ${agua} d="M0 208q25-9 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0v52H0z"/>
    <g fill="none" stroke="${f.onda}" stroke-width="3.5" stroke-linecap="round" class="ondas"><path d="M150 222q50 14 100 0M126 236q74 18 148 0M36 226q14-6 28 0M326 232q14-6 28 0"/></g>
  </svg>`;
}

// Vista previa de una prenda en la tienda.
export const muestra = (id, zona) =>
  zona === "fondo"
    ? `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${FONDOS[id].detras()}<path fill="${FONDOS[id].agua}" d="M0 208h400v52H0z"/></svg>`
    : `<svg viewBox="${{ cabeza: "50 -12 140 130", cara: "70 60 100 60", cuello: "65 110 110 85", cuerpo: "20 110 200 110" }[zona]}" aria-hidden="true">${DETRAS[id] ?? ""}${ROPA[id] ?? ""}${DELANTE[id] ?? ""}</svg>`;

const COMIDA = {
  guisantes: '<path d="M6 30Q30 52 54 20 40 62 14 48z" fill="#4e9a46" stroke="#3d3a2c" stroke-width="2"/><g fill="#8fd16a" stroke="#3d3a2c" stroke-width="1.5"><circle cx="20" cy="38" r="6"/><circle cx="31" cy="36" r="6"/><circle cx="41" cy="29" r="6"/></g>',
  lechuga: '<path d="M30 8q14-6 16 8 12 4 6 16 4 12-8 14-6 12-14 8-8 4-14-8-12-2-8-14-6-12 6-16 2-14 16-8z" fill="#8fd16a" stroke="#3d3a2c" stroke-width="2"/><path d="M30 14v34M30 28l-10-8M30 28l10-8M30 40l-9-6M30 40l9-6" stroke="#4e9a46" stroke-width="2.5" fill="none"/>',
  maiz: '<path d="M30 6q12 8 11 28t-11 20q-10 0-11-20T30 6z" fill="#ffd147" stroke="#3d3a2c" stroke-width="2"/><path d="M23 18h14M21 27h18M21 36h18M26 11v38M34 11v38" stroke="#d99a2b" stroke-width="1.5"/><path d="M19 30q-10 14 11 26 21-12 11-26-2 16-11 18-9-2-11-18z" fill="#5da850" stroke="#3d3a2c" stroke-width="2"/>',
  avena: '<path d="M8 28h44q0 24-22 24T8 28z" fill="#4f8fb8" stroke="#3d3a2c" stroke-width="2"/><ellipse cx="30" cy="28" rx="22" ry="7" fill="#f1dcae" stroke="#3d3a2c" stroke-width="2"/><g fill="#c99a56"><ellipse cx="22" cy="27" rx="4" ry="2"/><ellipse cx="33" cy="29" rx="4" ry="2"/><ellipse cx="40" cy="26" rx="3" ry="1.7"/></g>',
  sandia: '<path d="M6 22h48q-2 28-24 28T6 22z" fill="#4e9a46" stroke="#3d3a2c" stroke-width="2"/><path d="M11 22h38q-3 21-19 21T11 22z" fill="#f0605c"/><g fill="#3d3a2c"><circle cx="22" cy="29" r="1.8"/><circle cx="31" cy="34" r="1.8"/><circle cx="39" cy="28" r="1.8"/></g>',
  tarta: '<path d="M10 28h40v22H10z" fill="#7cc4a2" stroke="#3d3a2c" stroke-width="2"/><path d="M10 28q0-8 20-8t20 8q-3 8-7 2-4 8-8 0-5 8-9 0-5 7-8 0-5 5-8-2z" fill="#fff" stroke="#3d3a2c" stroke-width="2"/><path d="M30 20V10" stroke="#d6405b" stroke-width="3"/><circle cx="30" cy="7" r="3" fill="#ffb648"/>',
};
export const dibujoComida = (id) => `<svg viewBox="0 0 60 60" aria-hidden="true">${COMIDA[id]}</svg>`;
