/* Startbildschirm: "Update News" oben links. Oeffnet eine Liste mit allem, was neu ist. */
const $ = id => document.getElementById(id);
const NEU = [
  ['Version 10', [
    ['Gebäude', 'Du läufst jetzt überall einfach durch die Tür. Kein Teleport und kein Ladebildschirm mehr. Die Police kann dir ins Haus folgen.'],
    ['Banküberfall', 'Wachen und Kameras umgehen, Tresor aufbohren oder den Code finden, Tasche selbst füllen, rausrennen und fliehen.'],
    ['Story', 'Jetzt 20 Kapitel. Kapitel 1 bis 10 sind länger, 11 bis 20 sind neu. Deine Entscheidungen zählen, und mitten in Missionen wird gespeichert.'],
    ['Ultra-Grafik', 'Echtes Umgebungslicht, Räume hinter den Fenstern und Kino-Unschärfe. Nur auf der Stufe Ultra, damit sonst nichts ruckelt.'],
  ]],
  ['Version 9', [
    ['Figuren', 'Alle Menschen sind neu: Gesichter, Haare, Bärte, Kleidung und Mimik. Der Held heißt überall Jamy.'],
    ['Flughafen', 'Flugzeuge, Hubschrauber und Fallschirm. Mit Terminal, Tower, großem Flugzeug zum Einsteigen und festem Zaun.'],
    ['Gym', 'Trainiere an echten Geräten. Jamy bekommt sichtbar Muskeln.'],
    ['Freizeit', 'Bowling-Arena, neuer Basketballplatz, Angeln und Jetski.'],
    ['Villa', 'Stell deine Möbel selbst auf und feiere Partys.'],
    ['Freunde', 'Unternimm etwas mit Mia oder Joe und hol dir Boni.'],
    ['Friseur', 'Neuer Laden mit Spiegel und Vorschau für Haare und Bart.'],
    ['Bruno', 'Füttere ihn mit echtem Futter. Zu Hause kommt er mit rein.'],
    ['Nachrichten', 'Radio und Handy berichten, was Jamy angestellt hat.'],
    ['Stadt', 'Geschwungene Straßen und ein schönerer Hafen mit Segelbooten.'],
    ['Klettern', 'Jamy klettert jetzt viel natürlicher.'],
    ['Einstieg', 'Kurze Erklärungen am Anfang. Du kannst sie überspringen.'],
  ]],
  ['Fehler behoben', [
    ['Wetter', 'Im Tunnel regnet und schneit es nicht mehr.'],
    ['Autos', 'Volles Tuning lässt sich wieder lenken. Schnelle Autos sind langsamer. Rico und andere Fahrer bleiben auf der Straße und nehmen Kurven enger.'],
    ['Bedienung', 'Vom Bruno-Rad kommst du wieder zum normalen Rad zurück.'],
    ['Missionen', 'Das Foto-Ziel in Kapitel 8 ist erreichbar.'],
    ['Boote', 'Kein Wasser mehr im Boot, und die Segel sind zu sehen.'],
    ['Auspuff', 'Flammen kommen nur noch kurz beim Bremsen und Hochschalten.'],
  ]],
];
export function news() {
  $('boot').insertAdjacentHTML('beforeend', `<button id="news-auf" aria-haspopup="dialog"><b>Update News</b><span>Version 10</span></button><div id="news" role="dialog" aria-modal="true" aria-labelledby="news-t" hidden><div class="blatt"><header><div><h2 id="news-t">Update News</h2><p>Update gemacht von Aland</p></div><button id="news-zu">Schließen</button></header><div id="news-liste" tabindex="0">${NEU.map(([t, L]) => `<section><h3>${t}</h3><dl>${L.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section>`).join('')}</div></div></div>`);
  const N = $('news'), zu = () => { if (N.hidden) return; N.hidden = true; $('news-auf').focus({ preventScroll: true }); };
  $('news-auf').addEventListener('click', e => { e.stopPropagation(); N.hidden = false; $('news-liste').scrollTop = 0; $('news-zu').focus({ preventScroll: true }); });
  N.addEventListener('click', e => { e.stopPropagation(); if (e.target === N || e.target.closest('#news-zu')) zu(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') zu(); });
}
