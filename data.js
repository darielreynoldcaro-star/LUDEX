const SEED = {
  "Press banca": ["Press banca","Pecho","Barra","Baja la barra controladamente al pecho y empuja sin rebotar.","No arquees excesivamente la espalda ni rebotes la barra."],
  "Press inclinado con mancuernas": ["Press inclinado con mancuernas","Pecho","Mancuernas","Mantén las escápulas estables y controla el descenso.","No choques las mancuernas ni acortes el recorrido."],
  "Aperturas con mancuernas": ["Aperturas con mancuernas","Pecho","Mancuernas","Flexiona ligeramente los codos y abre hasta un estiramiento cómodo.","No conviertas el movimiento en un press."],
  "Jalón al pecho": ["Jalón al pecho","Espalda","Polea","Lleva la barra hacia la parte alta del pecho con el torso estable.","No tires detrás de la nuca ni balancees el cuerpo."],
  "Remo con mancuerna": ["Remo con mancuerna","Espalda","Mancuerna","Lleva el codo hacia la cadera manteniendo la espalda neutra.","No gires el tronco para levantar más peso."],
  "Sentadilla": ["Sentadilla","Cuádriceps","Barra","Desciende con control manteniendo el pie apoyado y el tronco firme.","No levantes los talones ni colapses las rodillas."],
  "Peso muerto rumano": ["Peso muerto rumano","Isquiotibiales","Barra o mancuernas","Lleva la cadera atrás con rodillas ligeramente flexionadas.","No redondees la zona lumbar."],
  "Prensa de piernas": ["Prensa de piernas","Cuádriceps","Máquina","Baja hasta donde mantengas la pelvis estable y empuja con todo el pie.","No bloquees las rodillas."],
  "Press militar": ["Press militar","Hombros","Barra o mancuernas","Empuja sobre la cabeza con abdomen firme.","No hiperextiendas la espalda."],
  "Elevaciones laterales": ["Elevaciones laterales","Hombros","Mancuernas","Eleva los brazos ligeramente flexionados hasta la altura del hombro.","No uses impulso excesivo."],
  "Curl de bíceps": ["Curl de bíceps","Bíceps","Mancuernas","Flexiona los codos manteniéndolos cerca del cuerpo.","No balancees el torso."],
  "Extensión de tríceps en polea": ["Extensión de tríceps en polea","Tríceps","Polea","Extiende los codos sin mover los hombros.","No abras los codos hacia fuera."],
  "Hip thrust": ["Hip thrust","Glúteos","Barra","Empuja con los talones y aprieta glúteos arriba.","No hiperextiendas la lumbar."],
  "Dominadas": ["Dominadas","Espalda","Peso corporal","Tira con los codos hacia abajo y atrás.","No balancees el cuerpo en exceso."],
  "Peso muerto": ["Peso muerto","Espalda","Barra","Mantén la barra cerca del cuerpo y la espalda neutra.","No redondees la zona lumbar."]
};

const LIBTXT = `
Pecho|Barra|Press banca agarre amplio;Press banca agarre inverso;Press banca con tempo;Press banca Larsen;Press inclinado agarre cerrado;Press declinado agarre cerrado;Press floor press;Press banca unilateral con landmine
Pecho|Mancuernas|Press squeeze;Press hexagonal;Press alterno en banco;Press unilateral en banco;Aperturas planas;Aperturas declinadas;Press inclinado neutro;Press con mancuernas en el suelo
Pecho|Polea|Press unilateral en polea;Press de pie en polea;Cruce unilateral de polea;Cruce de polea a media altura;Apertura en polea tumbado
Pecho|Máquina|Press convergente;Press horizontal guiado;Press declinado en máquina;Aperturas en peck deck;Press unilateral en máquina
Pecho|Peso corporal|Flexiones inclinadas;Flexiones con rodillas;Flexiones arqueras;Flexiones pseudo planche;Flexiones espartanas;Flexiones en anillas;Flexiones con pausa;Flexiones estrechas;Flexiones explosivas
Espalda|Barra|Remo Yates;Remo con barra T;Remo con barra landmine;Remo con agarre amplio;Remo con agarre estrecho;Peso muerto con déficit;Peso muerto con pausa;Rack pull;Seal row
Espalda|Mancuernas|Remo pecho apoyado;Remo inclinado bilateral;Remo gorila;Remo Meadows;Remo en banco inclinado;Pullover cruzado;Pájaro con apoyo de pecho
Espalda|Polea|Remo sentado agarre estrecho;Remo sentado agarre amplio;Remo unilateral en polea;Jalón unilateral;Jalón con brazos rectos;Jalón supino;Remo alto en polea
Espalda|Máquina|Remo pecho apoyado en máquina;Remo iso-lateral;Jalón convergente;Pullover en máquina;Extensión lumbar en máquina
Espalda|Peso corporal|Dominada escapular;Dominada con pausa;Dominada excéntrica;Dominada en anillas;Chin-up;Australian pull-up;Remo invertido con pies elevados;Extensión de espalda en suelo
Hombros|Barra|Press militar de pie;Press militar sentado;Push press;Z press;Press Bradford;Remo al mentón agarre amplio;Encogimiento detrás del cuerpo
Hombros|Mancuernas|Press Arnold sentado;Press Arnold de pie;Elevación lateral sentado;Elevación lateral parcial;Elevación lateral inclinada;Elevación frontal alterna;Elevación frontal con disco;Pájaro sentado;Pájaro tumbado;Y raise con mancuernas;Press cubano
Hombros|Polea|Elevación lateral unilateral;Elevación lateral detrás del cuerpo;Elevación frontal unilateral;Face pull con rotación externa;Rotación externa en polea;Rotación interna en polea;Pájaro unilateral en polea
Hombros|Máquina|Press de hombros en máquina;Elevación lateral en máquina;Pájaro inverso en máquina;Encogimiento en máquina
Bíceps|Barra|Curl de arrastre;Curl spider con barra;Curl inverso EZ;Curl 21 con barra;Curl estricto contra pared;Curl con barra agarre amplio;Curl con barra agarre estrecho
Bíceps|Mancuernas|Curl Zottman;Curl spider con mancuernas;Curl bayesiano con mancuerna;Curl martillo cruzado;Curl martillo sentado;Curl alterno supinando;Curl de concentración sentado;Curl isométrico
Bíceps|Polea|Curl bayesiano;Curl unilateral supino;Curl con barra recta en polea;Curl con cuerda;Curl spider en polea;Curl detrás del cuerpo
Bíceps|Máquina|Curl predicador unilateral;Curl de bíceps sentado en máquina
Tríceps|Barra|Press francés con barra EZ;Press francés sentado;Press francés de pie;Extensión tumbado agarre cerrado;JM press;Press Tate
Tríceps|Mancuernas|Extensión unilateral sobre cabeza;Extensión a dos manos sobre cabeza;Press francés inclinado;Press francés declinado;Patada cruzada;Extensión tumbado alterna
Tríceps|Polea|Extensión unilateral inversa;Extensión con barra V;Extensión con barra recta;Extensión cruzada;Extensión por encima de la cabeza con cuerda;Pressdown unilateral
Tríceps|Peso corporal|Flexiones cerradas;Flexiones diamante inclinadas;Fondos asistidos;Fondos en anillas
Antebrazos|Mancuernas|Curl martillo inverso;Pronación de muñeca;Supinación de muñeca;Desviación radial;Desviación cubital;Extensión de muñeca;Agarre estático con mancuernas
Antebrazos|Barra|Wrist roller con barra;Curl de muñeca detrás de espalda;Sujeción de barra;Curl inverso estricto
Antebrazos|Otro|Pinza con discos;Toalla colgado;Agarre con gripper;Extensión de dedos con banda;Caminata con maleta
Abdomen|Peso corporal|Crunch inverso;Crunch con piernas elevadas;Crunch vertical;Toe touches;Flutter kicks;Tijeras abdominales;Plancha con toque de hombros;Plancha con elevación de pierna;Plancha caminando;Plancha Copenhagen;Bird dog;Hollow rocks;Tuck-up;Jackknife;Windshield wipers;L-sit;V-sit;Bear plank;Dead bug con banda
Abdomen|Polea|Crunch arrodillado;Crunch de pie en polea;Woodchop alto a bajo;Woodchop bajo a alto;Rotación de tronco en polea;Pallof press medio arrodillado;Pallof press con paso
Abdomen|Máquina|Rotación de tronco en máquina;Abdominales en máquina sentado
Abdomen|Otro|Rueda abdominal de rodillas;Rueda abdominal de pie;Plancha con rueda;Dragon flag;Sit-up en banco declinado;Crunch en banco declinado
Cuádriceps|Barra|Sentadilla Zercher;Sentadilla Anderson;Sentadilla con pausa;Sentadilla 1 y 1/4;Sentadilla con talones elevados;Sentadilla frontal con pausa;Sentadilla safety bar;Sentadilla overhead;Sentadilla hack con barra
Cuádriceps|Mancuernas|Zancada inversa;Zancada lateral;Zancada cruzada;Sentadilla ciclista;Sentadilla con talones elevados;Sentadilla goblet con pausa;Step-up lateral;Split squat;Sentadilla española con mancuerna
Cuádriceps|Máquina|Prensa unilateral;Prensa inclinada;Prensa vertical;Extensión unilateral de cuádriceps;Hack squat inversa;Sentadilla pendular;Belt squat;Sissy squat asistida
Cuádriceps|Peso corporal|Sentadilla a caja;Sentadilla isométrica en pared;Sentadilla pistol asistida;Sentadilla shrimp;Sentadilla cosaca;Zancada estática;Step-down
Isquiotibiales|Barra|Peso muerto piernas rígidas;Peso muerto rumano con pausa;Buenos días sentado;Buenos días con safety bar;Peso muerto sumo elevado
Isquiotibiales|Mancuernas|Curl femoral deslizante;Peso muerto rumano B-stance;Peso muerto maleta a una pierna
Isquiotibiales|Máquina|Curl femoral unilateral sentado;Curl femoral unilateral tumbado;Curl femoral de pie unilateral;Glute ham raise;Nordic curl asistido
Isquiotibiales|Peso corporal|Curl femoral con toalla;Curl femoral con fitball;Nordic curl excéntrico;Puente de isquios con talones elevados
Glúteos|Barra|Hip thrust con pausa;Hip thrust con banda;Puente de glúteos con barra;Sentadilla sumo;Peso muerto rumano sumo;Zancada larga con barra;Step-up con barra
Glúteos|Mancuernas|Peso muerto sumo con mancuerna;Zancada reversa larga;Sentadilla sumo goblet;Step-up alto con mancuernas;Patada de glúteo con mancuerna
Glúteos|Polea|Pull through en polea;Abducción de cadera de pie;Extensión de cadera en polea;Patada diagonal en polea
Glúteos|Máquina|Glute drive;Extensión de cadera en máquina;Abducción sentado;Abducción inclinada;Patada posterior unilateral en máquina
Glúteos|Peso corporal|Puente frog pumps;Frog pumps;Fire hydrant;Donkey kicks;Abducción lateral tumbado;Puente marchando;Puente isométrico;Clamshell lateral
Gemelos|Máquina|Elevación de talones en prensa;Elevación de talones en hack squat;Elevación de talones unilateral en máquina;Elevación de sóleo sentado;Elevación de gemelos donkey
Gemelos|Mancuernas|Elevación de talones de pie con mancuernas;Elevación de talones sentado con mancuerna;Elevación unilateral en escalón
Gemelos|Peso corporal|Elevación de talones en escalón;Elevación de sóleo con rodillas flexionadas;Saltos a la comba;Pogos;Saltos en puntas
Cuerpo completo|Kettlebell|Kettlebell deadlift;Kettlebell snatch alterno;Kettlebell clean and press;Kettlebell front squat;Kettlebell windmill;Kettlebell high pull;Kettlebell reverse lunge;Kettlebell renegade row
Cuerpo completo|Barra|Hang clean;Hang power clean;Power snatch;Hang snatch;Overhead squat;Barbell complex;Push jerk;Split jerk;Clean pull;Snatch pull
Cuerpo completo|Mancuernas|Devil press;Man maker;Dumbbell thruster;Renegade row con flexión;Sentadilla y press;Zancada y press;Peso muerto y remo
Cuerpo completo|Banda|Paseo lateral con banda;Pallof walkout;Sentadilla y remo con banda;Press antirotación;Good morning con banda
Cuerpo completo|Peso corporal|Inchworm;Salto al cajón;Salto horizontal;Bear crawl lateral;Crab walk;Skater jumps;Tuck jumps;Broad jumps;Sprawl;Squat thrust;Plank jack;Lateral shuffle
Cuerpo completo|Otro|Empuje de trineo;Arrastre de trineo;Golpes con balón medicinal;Lanzamiento rotacional de balón;Slams con balón medicinal;Lanzamiento de balón al suelo;Battle rope alterno;Battle rope doble
Cardio|Otro|Caminata inclinada;Carrera continua;Intervalos en cinta;Bicicleta de aire;Bicicleta de spinning;Remo por intervalos;Escaladora;Cuerda de batalla por intervalos;Natación;Ciclismo exterior;Senderismo;Marcha en sitio
Cardio|Peso corporal|Rodillas altas;Talones al glúteo;Comba;Saltos laterales;Carrera en el sitio;Burpee sin flexión;Burpee con salto;Sprint en cuesta;Skipping;Boxeo de sombra por rondas
Movilidad|Peso corporal|Rotación torácica en cuadrupedia;Rotación 90/90 de cadera;Estiramiento 90/90;World greatest stretch;Estiramiento de piriforme;Estiramiento de isquiotibiales;Estiramiento de cuádriceps;Estiramiento de gemelos;Estiramiento de pectoral;Dislocaciones de hombro con banda;Wall slides;Círculos de cadera;Círculos de hombros;Movilidad de tobillo en pared;Estiramiento de flexor de cadera;Postura del niño;Perro boca abajo;Cossack squat de movilidad

Pecho|Barra|Press banca;Press inclinado con barra;Press declinado con barra;Press banca agarre cerrado;Press banca con pausa
Pecho|Mancuernas|Press inclinado con mancuernas;Press plano con mancuernas;Press declinado con mancuernas;Aperturas con mancuernas;Aperturas inclinadas;Pullover con mancuerna
Pecho|Polea|Cruces en polea;Cruces en polea alta;Cruces en polea baja;Press en polea
Pecho|Máquina|Press de pecho en máquina;Contractor de pecho;Press inclinado en máquina
Pecho|Peso corporal|Flexiones;Flexiones diamante;Flexiones declinadas;Flexiones con palmada;Fondos en paralelas;Fondos en banco

Espalda|Barra|Peso muerto;Peso muerto sumo;Remo con barra;Remo Pendlay;Remo con barra agarre supino
Espalda|Mancuernas|Remo con mancuerna;Remo con mancuerna a una mano;Pullover con mancuerna;Remo renegade
Espalda|Polea|Jalón al pecho;Jalón con agarre neutro;Jalón agarre abierto;Remo en polea baja;Remo en polea alta;Face pull;Pullover en polea
Espalda|Máquina|Remo en máquina;Jalón en máquina;Remo Hammer;Hiperextensiones
Espalda|Peso corporal|Dominadas;Dominadas supinas;Dominadas neutras;Dominadas asistidas;Remo invertido;Superman

Hombros|Barra|Press militar;Press push press;Remo al mentón;Encogimientos con barra
Hombros|Mancuernas|Elevaciones laterales;Elevaciones frontales;Pájaros con mancuernas;Press con mancuernas sentado;Press Arnold;Encogimientos con mancuernas;Elevaciones laterales inclinadas
Hombros|Polea|Face pull;Elevaciones laterales en polea;Elevaciones frontales en polea;Pájaros en polea
Hombros|Máquina|Press de hombros en máquina;Elevaciones laterales en máquina

Bíceps|Barra|Curl con barra;Curl con barra EZ;Curl predicador con barra
Bíceps|Mancuernas|Curl de bíceps;Curl martillo;Curl concentrado;Curl alterno;Curl inclinado;Curl 21s
Bíceps|Polea|Curl en polea;Curl en polea alta;Curl martillo en polea
Bíceps|Máquina|Curl en máquina;Curl predicador en máquina

Tríceps|Polea|Extensión de tríceps en polea;Extensión de tríceps sobre la cabeza;Patada de tríceps en polea;Extensión con cuerda
Tríceps|Barra|Press cerrado;Press francés;Extensión de tríceps tumbado
Tríceps|Mancuernas|Extensión de tríceps con mancuerna;Patada de tríceps;Press francés con mancuernas
Tríceps|Peso corporal|Fondos en banco;Fondos en paralelas;Flexiones diamante

Antebrazos|Mancuernas|Curl de muñeca;Curl inverso;Curl de muñeca inverso
Antebrazos|Barra|Curl inverso con barra;Curl de muñeca con barra
Antebrazos|Otro|Paseo de granjero;Hang dead;Pinch grip

Abdomen|Peso corporal|Plancha;Plancha lateral;Crunch;Crunch bicicleta;Elevación de piernas;Elevación de piernas colgado;Bicho muerto;Mountain climbers;V-ups;Russian twist
Abdomen|Polea|Crunch en polea;Woodchop;Pallof press
Abdomen|Máquina|Crunch en máquina;Elevación de piernas en máquina
Abdomen|Otro|Rueda abdominal;Ab wheel;Hollow hold

Cuádriceps|Barra|Sentadilla;Sentadilla frontal;Sentadilla alta barra;Sentadilla baja barra;Sentadilla pausada;Zancadas con barra
Cuádriceps|Mancuernas|Sentadilla goblet;Zancadas;Zancadas caminando;Sentadilla búlgara;Step-up;Sentadilla con mancuernas
Cuádriceps|Máquina|Prensa de piernas;Extensión de cuádriceps;Hack squat;Sissy squat;Prensa horizontal
Cuádriceps|Peso corporal|Sentadilla libre;Sentadilla pistol;Sentadilla isométrica;Jump squat

Isquiotibiales|Barra|Peso muerto rumano;Peso muerto rumano con déficit;Buenos días
Isquiotibiales|Mancuernas|Peso muerto rumano con mancuernas;Peso muerto a una pierna
Isquiotibiales|Máquina|Curl femoral tumbado;Curl femoral sentado;Curl femoral de pie
Isquiotibiales|Peso corporal|Puente de glúteos a una pierna;Nordic curl

Glúteos|Barra|Hip thrust;Hip thrust a una pierna;Peso muerto sumo;Buenos días
Glúteos|Polea|Patada de glúteo en polea;Abducción en polea;Pull through
Glúteos|Máquina|Abducción de cadera;Patada de glúteo en máquina;Hip thrust en máquina
Glúteos|Peso corporal|Puente de glúteos;Patada de glúteo;Clamshell;Monster walk
Glúteos|Banda|Abducción con banda;Puente con banda;Patada con banda

Gemelos|Máquina|Elevación de talones de pie;Elevación de talones sentado;Prensa de gemelos
Gemelos|Peso corporal|Elevación de talones;Elevación de talones a una pierna;Saltos de gemelo
Gemelos|Mancuernas|Elevación de talones con mancuerna

Cuerpo completo|Kettlebell|Swing con kettlebell;Turkish get-up;Sentadilla goblet con kettlebell;Clean con kettlebell;Snatch con kettlebell;Press con kettlebell
Cuerpo completo|Peso corporal|Burpees;Escaladores;Jumping jacks;Bear crawl;Thruster con peso corporal
Cuerpo completo|Banda|Sentadilla con banda;Remo con banda;Press de pecho con banda;Peso muerto con banda
Cuerpo completo|Otro|Battle ropes;Sled push;Sled pull;Farmer walk;Wall ball
Cuerpo completo|Barra|Thruster;Clean;Power clean;Snatch;Clean and jerk

Cardio|Otro|Caminata rápida;Cinta de correr;Bicicleta estática;Elíptica;Remo ergómetro;Comba;Assault bike;SkiErg;Stair climber
Cardio|Peso corporal|Correr;Sprints;Shadow boxing;Burpees cardio

Movilidad|Peso corporal|Cat-cow;World's greatest stretch;Hip flexor stretch;Thoracic rotation;Deep squat hold
`.trim();

const slug = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const TIME = [
  "Plancha",
  "Plancha lateral",
  "Battle ropes",
  "Paseo de granjero",
  "Bicho muerto",
  "Hollow hold",
  "Farmer walk",
  "Sled push",
  "Sled pull",
  "Deep squat hold",
  "Wall ball",
];

const LIB = [];
LIBTXT.split("\n").forEach((l) => {
  l = l.trim();
  if (!l || !l.includes("|")) return;
  const parts = l.split("|");
  if (parts.length < 3) return;
  const [g, q, n] = parts;
  n.split(";").forEach((name) => {
    name = name.trim();
    if (!name) return;
    const s = SEED[name] || [];
    const isTime =
      g === "Cardio" ||
      TIME.includes(name) ||
      name.toLowerCase().includes("plancha") ||
      name.toLowerCase().includes("hold");
    LIB.push({
      id: slug(name),
      name,
      muscle: g.trim(),
      equip: q.trim(),
      type: isTime ? "t" : q.trim() === "Peso corporal" ? "b" : "w",
      how: s[2] || "Controla la subida y la bajada, sin impulso y con un rango cómodo.",
      mistakes: s[3] || "No sacrifiques la técnica por levantar más peso.",
    });
  });
});

// Deduplicate by id
const seen = new Set();
const LIB_UNIQUE = [];
LIB.forEach((x) => {
  if (!seen.has(x.id)) {
    seen.add(x.id);
    LIB_UNIQUE.push(x);
  }
});
LIB.length = 0;
LIB.push(...LIB_UNIQUE);

const OLDID = {};
Object.keys(SEED).forEach((n, i) => (OLDID["e" + i] = slug(n)));


const TPL=[
{id:'t-pecho',n:'Pecho',lv:'Principiante',d:'Empuje básico para empezar con buena técnica.',x:'press-banca:3x8:90,press-inclinado-con-mancuernas:3x10:90,aperturas-con-mancuernas:3x12:60,cruces-en-polea:3x12:60,flexiones:3x10:60'},
{id:'t-espalda',n:'Espalda',lv:'Principiante',d:'Tirones para una espalda fuerte y postura sana.',x:'jalon-al-pecho:3x10:90,remo-con-mancuerna:3x10:75,remo-en-polea-baja:3x12:75,face-pull:3x15:60,hiperextensiones:3x12:60'},
{id:'t-hombros',n:'Hombros',lv:'Principiante',d:'Hombros completos sin cargar de más las articulaciones.',x:'press-con-mancuernas-sentado:3x10:90,elevaciones-laterales:3x15:60,pajaros-con-mancuernas:3x15:60,face-pull:3x15:60,encogimientos-con-mancuernas:3x12:60'},
{id:'t-brazos',n:'Bíceps y tríceps',lv:'Principiante',d:'Brazos en una sola sesión.',x:'curl-con-barra:3x10:75,curl-martillo:3x12:60,curl-en-polea:3x12:60,extension-de-triceps-en-polea:3x12:60,press-frances:3x10:75,fondos-en-banco:3x12:60'},
{id:'t-piernas',n:'Piernas',lv:'Principiante',d:'Cuádriceps, isquios y gemelos.',x:'sentadilla:3x8:120,prensa-de-piernas:3x10:90,peso-muerto-rumano:3x10:90,curl-femoral-tumbado:3x12:75,extension-de-cuadriceps:3x12:75,elevacion-de-talones-de-pie:4x15:60'},
{id:'t-gluteos',n:'Glúteos',lv:'Principiante',d:'Glúteos y parte posterior de la pierna.',x:'hip-thrust:4x10:90,sentadilla-bulgara:3x10:90,peso-muerto-rumano-con-mancuernas:3x10:90,patada-de-gluteo-en-polea:3x12:60,abduccion-de-cadera:3x15:60'},
{id:'t-abdomen',n:'Abdomen y core',lv:'Principiante',d:'Zona media estable. En planchas, las repeticiones son segundos.',x:'plancha:3x40:45,crunch:3x15:45,elevacion-de-piernas:3x12:45,bicho-muerto:3x12:45,plancha-lateral:3x30:45,russian-twist:3x20:45'},
{id:'t-full',n:'Cuerpo completo',lv:'Principiante',d:'Todo el cuerpo en una sesión; ideal 3 días por semana.',x:'sentadilla-goblet:3x10:90,press-plano-con-mancuernas:3x10:90,remo-con-mancuerna:3x10:90,press-con-mancuernas-sentado:3x10:75,peso-muerto-rumano-con-mancuernas:3x10:90,plancha:3x30:45'},
{id:'t-empuje',n:'Empuje',lv:'Intermedio',d:'Pecho, hombros y tríceps.',x:'press-banca:4x8:90,press-con-mancuernas-sentado:3x10:90,press-inclinado-con-mancuernas:3x10:90,elevaciones-laterales:3x15:60,extension-de-triceps-en-polea:3x12:60,fondos-en-banco:3x12:60'},
{id:'t-tiron',n:'Tirón',lv:'Intermedio',d:'Espalda y bíceps.',x:'dominadas-asistidas:3x8:90,remo-con-barra:4x8:90,jalon-al-pecho:3x10:75,face-pull:3x15:60,curl-con-barra:3x10:75,curl-martillo:3x12:60'},
{id:'t-runner',n:'Fuerza para corredores',lv:'Principiante',d:'Piernas y core fuertes para correr mejor y con menos lesiones.',x:'sentadilla-goblet:3x10:90,zancadas:3x10:75,peso-muerto-rumano-con-mancuernas:3x10:90,elevacion-de-talones-de-pie:3x15:60,puente-de-gluteos:3x15:45,plancha:3x40:45'}
];
const PROG=[
{n:'3 días · Cuerpo completo',d:'Lunes, miércoles y viernes. La opción más simple para empezar.',days:{0:'t-full',2:'t-full',4:'t-full'}},
{n:'4 días · Una zona por día',d:'Pecho, espalda, piernas y hombros, con descanso entre sesiones.',days:{0:'t-pecho',1:'t-espalda',3:'t-piernas',4:'t-hombros'}},
{n:'5 días · Empuje, tirón y pierna',d:'Para quienes ya llevan un tiempo entrenando.',days:{0:'t-empuje',1:'t-tiron',2:'t-piernas',4:'t-empuje',5:'t-tiron'}}
];
