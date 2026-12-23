// ======================================================================
//  CERVEAU DE LA CAGE ROYALE : modifie librement les réglages et les phrases
//  {p} = pseudo du combattant · {a} = son adversaire · {n} = nombre de victoires
// ======================================================================

const NOM_LIVE = 'CAGE ROYALE';
const NOM_BOSS = 'LE CHALLENGER';
const MOTS_ENTREE = ['combat', 'combats', 'fight', 'cbt', 'je me bats', 'baston'];   // un message qui contient un de ces mots = il entre dans la file

// ---- réglages du combat ----
const PV_VIEWER = 100;          // points de vie d'un viewer
const PV_BOSS = 115;            // points de vie du Challenger (un peu plus costaud)
const COUP_MIN = 5, COUP_MAX = 12;   // dégâts d'un coup normal
const FORCE_BOSS = 1.07;        // le Challenger tape 7 % plus fort (un peu moins qu'avant)
const CHANCE_BOSS = 0.53;       // le Challenger porte 53 % des coups
const DUREE_MAX = 32;           // secondes : au-delà, décision des juges (le plus de vie gagne)
// cadeaux pendant SON combat : plus le cadeau est gros, plus le coup est fort.
// 1 pièce = 10 · 5 = 24 · 10 = 30 · 30 = 40 · 100 = 50 · 500 = 64 · 1000 = 70 · 5000 = 84 (max 88)
// MAXI CADEAU (PIECES_KO pièces ou plus, ex. Lion 29 999 / Univers 44 999) = K.O. en un coup
const PIECES_KO = 29999;
function degatsCadeau(pieces) { return Math.min(88, Math.round(10 + 20 * Math.log10(Math.max(1, pieces)))); }
const OBJECTIF_LIKES = 500;     // tous les 500 likes : le public soigne le viewer qui combat (+25 PV)
const SOIN_LIKES = 25;
const PIECES_VIP = 30;          // 30 pièces quand on attend = combat juste après

const PROMO_TEXTE = '';         // ex. '🎓 Ma formation 👉 lien en bio' (vide = pas de bandeau)
const PROMO_TOUTES = 45;
const PROMO_DUREE = 12;
const MUSIQUE_VOLUME = 0.3;

// ---- le commentateur ----
const PRESENTE_ROI = [
  'Dans le coin rouge, le roi de la cage : {p}, {n} victoire{s} !',
  'Coin rouge : {p}, toujours invaincu ce soir, {n} victoire{s} !',
];
const PRESENTE_BOSS = [
  'Dans le coin rouge, le patron de la cage : le Challenger !',
  'Coin rouge : le Challenger, et il a faim !',
];
const PRESENTE_DEFI = [
  'Dans le coin bleu, {p} ! Combat !',
  'Et face à lui, {p} ! Que le combat commence !',
  'Coin bleu : {p}, qui vient chercher la ceinture ! Combat !',
];
const PHRASES_KO = [
  'K.O. ! {p} est au tapis !',
  'Quel coup ! {p} voit des étoiles !',
  'Terminé ! {p} ne se relève pas !',
];
const PHRASES_NOUVEAU_ROI = [
  '{p} est le nouveau roi de la cage !',
  'La ceinture change de mains : {p} est roi !',
];
const PHRASES_DEFENSE = [
  '{p} garde la ceinture ! {n} victoires d’affilée !',
  'Encore une victoire pour {p} ! {n} d’affilée !',
];
const PHRASES_BOSS_GAGNE = [
  'Le Challenger reste le patron de la cage !',
  'Trop fort, le Challenger ! Qui sera le prochain ?',
];
const PHRASES_SUPER = [
  'Super coup de {p} !',
  'Énorme ! {p} envoie la puissance !',
  'Boum ! Le cadeau de {p} fait mal !',
];
const PHRASES_ATTENTE = [
  'Écris « combat » pour entrer dans la cage !',
  'Qui ose affronter le roi de la cage ? Écris « combat » !',
  'Tes cadeaux rendent tes coups plus forts pendant ton combat !',
  'La cage est ouverte. Écris « combat » !',
];
const PHRASE_LIKES = 'Le public pousse ! {p} récupère des forces !';

// ---------------- FILTRE ----------------
const INSULTES = ['ta soeur', 'ta mere', 'ta daronne', 'connard', 'connasse', 'encul', 'nique', 'ntm', 'fdp', 'batard',
  'ta gueule', 'tg', 'ftg', 'salaud', 'abruti', 'debile', 'con', 'conne', 'merde', 'enfoire', 'bouffon', 'boloss', 'pute', 'salope'];
const INTERDITS = ['pd', 'pede', 'tapette', 'negr', 'negre', 'bougnoul', 'youpin', 'bicot', 'hitler', 'nazi',
  'sieg', ' bite', 'chatte', 'sexe', 'sextape', 'sex tape', ' sex', 'nude', 'nudes', 'porn', 'suicide', 'tuer', ' tue ', 'assassin', 'etrangl', 'egorg', 'poignard', 'mort aux', 'viol ', 'violer', 'terror', 'bombe',
  'drogue', 'coke', 'http', 'www', '.com', '.fr',
  'loto', 'casino', 'paris sportif', 'betclic', 'winamax', 'pmu', 'cigarette', 'clope', 'vape', 'puff', 'chicha', ' joint', 'beuh', 'shit', 'cannabis',
  'alcool', 'vodka', 'whisky', 'bourre', 'scarif', ' arme', 'couteau', 'flingue', 'sang'];
const normalise = t => (' ' + String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') + ' ').replace(/[^a-z0-9 .]/g, ' ');
const contient = (s, m) => m.length <= 3 ? new RegExp('(^|\\s)' + m.trim().replace('.', '\\.') + '(\\s|$)').test(s) : s.includes(m);
const HAINE = ['hitler', 'itler', 'hitle', 'hytler', 'adolf', 'adolph', 'nazi', 'nazy', 'heil', 'hail hit', 'siegheil', 'reich', 'fuhrer', 'gestapo',
  'swastika', 'svastika', 'croix gamm', 'auschwitz', 'holocaust', 'shoah', 'chambre a gaz', 'white power', 'whitepower',
  'nigger', 'niga', 'nigha', 'nyga', 'negr', 'neger', 'negro', 'nagga', 'nigro', 'n word', 'nword', 'bamboula', 'macaque', 'singe noir',
  'bougnoul', 'youpin', 'bicot', 'chinetoq', 'chintok', 'raton', 'sale noir', 'sale arab', 'sale juif', 'sale renoi', 'sale beur'];
const LEET = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's', '€': 'e', '!': 'i', '|': 'i' };
const ecrase = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[013457@$€!|]/g, c => LEET[c] || c).replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1');
const HAINE_ECRASE = HAINE.map(ecrase);
function estHaine(t) {
  const brut = String(t);
  if (/[卐卍࿕࿖࿗࿘ᛋ]/.test(brut)) return true;
  const n = ' ' + brut.toLowerCase().replace(/[^a-z0-9]+/g, ' ') + ' ';
  if (/ (88|14 ?88|1488|kkk) /.test(n) || /k\s*k\s*k/i.test(brut)) return true;
  const s = ecrase(brut);
  return HAINE_ECRASE.some(m => m.length >= 3 && s.includes(m));
}
function estInterdit(t) { if (estHaine(t)) return true; const s = normalise(t); return INTERDITS.some(m => contient(s, m)); }
function estInsulte(t) { const s = normalise(t); return INSULTES.some(m => contient(s, m)); }
function veutCombattre(t) { const s = normalise(t); return MOTS_ENTREE.some(m => contient(s, m)); }
function nettoiePseudo(p) { return String(p || 'anonyme').replace(/[^\p{L}\p{N}_. -]/gu, '').slice(0, 16) || 'anonyme'; }

// ---------------- FAUX COMMENTAIRES (mode démo) ----------------
const FAUX = ['lucas', 'ines', 'kevin', 'sarah', 'mehdi', 'jules', 'lea', 'tom', 'yanis', 'clara', 'nono', 'manon', 'theo', 'amine', 'zoe', 'hugo', 'nina', 'ryan', 'bilal', 'sofia'];

if (typeof module !== 'undefined') module.exports = { estInterdit, estInsulte, veutCombattre };
