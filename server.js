// CAGE ROYALE — version EN LIGNE (pour faire le live uniquement depuis le téléphone)
// Un seul programme, sur un seul port (celui donné par l'hébergeur) :
//   1) sert le jeu :            https://ton-adresse/?live=1
//   2) relaie le live TikTok :  wss://ton-adresse/ws   (commentaires, cadeaux, likes → jeu)
// Compte TikTok à écouter : variable d'environnement TIKTOK_PSEUDO (sinon fruit_game_ia)
const { TikTokLiveConnection, WebcastEvent, ControlEvent, RoomIdRouteConfig } = require('tiktok-live-connector');
const { WebSocketServer } = require('ws');
const http = require('http'), fs = require('fs'), path = require('path');
try { RoomIdRouteConfig.skipFetchRoomIdFromEulerRoute = true; } catch (e) {}

const pseudo = (process.env.TIKTOK_PSEUDO || process.argv[2] || 'fruit_game_ia').replace('@', '').trim();
const PORT = Number(process.env.PORT) || 10000;

// ---------- 1) serveur du jeu (seulement ces fichiers-là) ----------
const FICHIERS = {
  '/index.html': 'text/html; charset=utf-8',
  '/cerveau.js': 'text/javascript; charset=utf-8',
  '/musique.mp3': 'audio/mpeg',
};
const serveur = http.createServer((req, res) => {
  let f = decodeURIComponent(req.url.split('?')[0]); if (f === '/') f = '/index.html';
  if (f === '/ping') { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('ok ' + etat); }
  const type = FICHIERS[f];
  if (!type) { res.writeHead(404); return res.end(); }
  const p = path.join(__dirname, f);
  fs.stat(p, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': type, 'Last-Modified': st.mtime.toUTCString(), 'Cache-Control': 'no-store' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(p).pipe(res);
  });
});

// ---------- 2) relais TikTok → jeu ----------
const wss = new WebSocketServer({ server: serveur, path: '/ws' });
const envoie = m => wss.clients.forEach(c => c.readyState === 1 && c.send(JSON.stringify(m)));
let etat = 'en attente du live…';
// en ligne, le serveur n'accepte AUCUN message venant des navigateurs (personne ne peut envoyer de faux cadeaux)
wss.on('connection', ws => { ws.send(JSON.stringify({ type: 'statut', texte: etat })); ws.on('message', () => {}); });
// garde la connexion ouverte (certains hébergeurs coupent les connexions silencieuses)
setInterval(() => wss.clients.forEach(c => { try { c.ping(); } catch (e) {} }), 25000);
const statut = t => { etat = t; console.log(new Date().toLocaleTimeString('fr-FR'), t); envoie({ type: 'statut', texte: t }); };

// ATTENTION : le texte d'un commentaire est dans d.content (pas d.comment)
const qui = d => { const u = d.user || d; return u.uniqueId || u.displayId || u.username || u.nickname || 'anonyme'; };
const photo = d => { const u = d.user || d; return u.profilePictureUrl || u.avatarThumb?.url?.[0] || u.avatarMedium?.url?.[0] || u.profilePicture?.urls?.[0] || u.profilePicture?.url?.[0] || u.avatarThumb?.urlList?.[0] || null; };

let live = null, enCours = false;
async function connecte() {
  if (enCours) return; enCours = true;
  try { live?.disconnect?.(); } catch (e) {}
  live = new TikTokLiveConnection(pseudo, { enableExtendedGiftInfo: true });
  live.on(WebcastEvent.CHAT, d => {
    const texte = d.content ?? d.comment ?? '';
    console.log('💬', qui(d), ':', texte);
    envoie({ type: 'chat', pseudo: qui(d), texte, photo: photo(d) });
  });
  live.on(WebcastEvent.GIFT, d => {
    const type = d.giftDetails?.giftType ?? d.gift?.type ?? d.giftType;
    if (type === 1 && !d.repeatEnd) return;               // cadeau en série : on attend la fin du combo
    const unit = d.giftDetails?.diamondCount ?? d.gift?.diamondCount ?? d.extendedGiftInfo?.diamond_count ?? d.diamondCount ?? 1;
    const valeur = (unit || 1) * (d.repeatCount || d.comboCount || 1);
    console.log('🎁', qui(d), valeur, 'pièces');
    envoie({ type: 'gift', pseudo: qui(d), photo: photo(d), valeur });
  });
  live.on(WebcastEvent.LIKE, d => envoie({ type: 'like', n: d.likeCount || 1 }));
  live.on(WebcastEvent.STREAM_END, () => statut('live terminé'));
  live.on(ControlEvent.ERROR, e => console.log('⚠️ erreur :', String(e?.info || e?.message || e).split('\n')[0]));
  live.on(ControlEvent.DISCONNECTED, () => { statut('déconnecté, reconnexion…'); enCours = false; setTimeout(connecte, 5000); });
  try {
    const s = await live.connect();
    statut(`connecté à @${pseudo} ✅ (room ${s.roomId})`);
  } catch (e) {
    // pas plus souvent que toutes les 20 s : sinon TikTok bloque (erreur 403)
    statut('pas encore en live… ' + String(e?.message || e).split('\n')[0]);
    enCours = false; setTimeout(connecte, 20000); return;
  }
  enCours = false;
}

serveur.listen(PORT, '0.0.0.0', () => {
  console.log(`🎮 Jeu en ligne sur le port ${PORT}  ·  📡 relais pour @${pseudo}`);
  connecte();
});
