// Prüft die Notenrechnung an festen Beispielen, die von Hand nachgerechnet sind. Läuft mit Node: node pruefung/pruefen.js
// Die Datei gehört nicht zum Tool, sie wird weder geladen noch offline vorgehalten.
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), crypto = require("crypto");
const ordner = path.join(__dirname, "..");
const seite = fs.readFileSync(path.join(ordner, "index.html"));
const skripte = [...seite.toString("utf8").matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const ctx = vm.createContext({ console });
// Ohne document läuft nur der Rechenteil, die Oberfläche wird übersprungen
vm.runInContext(skripte[skripte.length - 1], ctx, { filename: "index.html" });
const R = vm.runInContext("({ notenspiegel, runden, alsNote, notenWert, zeitraumBerechnen, kursBerechnen, zeitraumFuerKurs, zeitraumSpanne, fensterAnfang, berechne, normalSumme, RUNDUNG_DRITTEL, RUNDUNG_GANZ, STANDARD_EINST, kopie })", ctx);

let fehler = 0, anzahl = 0;
const nah = (a, b) => typeof a === "number" && typeof b === "number" && Math.abs(a - b) < 1e-6;
function gleich(name, ist, soll) {
  anzahl++;
  const ok = typeof soll === "number" ? nah(ist, soll) : JSON.stringify(ist) === JSON.stringify(soll);
  if (!ok) { fehler++; console.log(`FALSCH  ${name}: ist ${JSON.stringify(ist)}, soll ${JSON.stringify(soll)}`); }
}

// ----- Notenspiegel: 100 Punkte, Grenzen 87, 74, 60, 45 und 18 Prozent -----
{
  const e = R.kopie(R.STANDARD_EINST);
  e.gesamt = 100;
  const ns = R.notenspiegel(e);
  gleich("Notenspiegel ohne Fehler", ns.fehler, []);
  gleich("Notenspiegel Punktgrenzen", ns.noten.map((n) => n.ab), [87, 74, 60, 45, 18, 0]);
  e.gesamt = 52;
  gleich("Notenspiegel 52 Punkte, halbe Punkte", R.notenspiegel(e).noten.map((n) => n.ab), [45, 38.5, 31, 23.5, 9.5, 0]);
}

// ----- Gaußfit: Jeder Balken wird mit der Zahl verglichen, die die Kurve in seiner Stufe erwartet. Die Höhe ist damit immer bestimmt -----
{
  const e = R.kopie(R.STANDARD_EINST);
  e.gesamt = 43;
  const ns = R.notenspiegel(e);
  gleich("Notenspiegel 43 Punkte", ns.noten.map((n) => n.ab), [37.5, 32, 26, 19.5, 7.5, 0]);
  const runde = (x) => Math.round(x * 10) / 10;
  // Die Arbeit, bei der die alte Rechnung eine Spitze von 260 lieferte: 5 und 5 in Nachbarstufen, 3 bei Gut
  const a = R.berechne([8, 10, 10.5, 15.5, 17.5, 19.5, 20, 20.5, 21, 22, 33.5, 36, 36], ns.noten, ns.maxPunkte);
  gleich("Balken 5 und 5 mit 3 bei Gut", a.anzahl, [0, 3, 0, 5, 5, 0]);
  gleich("Fit dazu: Zentrum, Breite, Spitze", [runde(a.fit.mu), runde(a.fit.sigma), runde(a.fit.a)], [20, 4.6, 6.8]);
  // Zehn Arbeiten in zwei gleich breiten Nachbarstufen: Zentrum auf der Grenze 25,5, Breite an der Untergrenze von einer halben Stufe (3),
  // Spitze 10 · 6 / (3 · Wurzel(2 Pi)) = 7,98
  const b = R.berechne([20, 21, 22, 23, 24, 26, 27, 28, 29, 30], ns.noten, ns.maxPunkte);
  gleich("Zwei Nachbarstufen: Zentrum", runde(b.fit.mu), 25.5);
  gleich("Zwei Nachbarstufen: Breite", runde(b.fit.sigma), 3);
  gleich("Zwei Nachbarstufen: Spitze", b.fit.a, 60 / (3 * Math.sqrt(2 * Math.PI)));
  const c = R.berechne([5, 12, 14, 16, 18, 20, 21, 22, 23, 24, 25, 27, 28, 30, 31, 33, 36, 40], ns.noten, ns.maxPunkte);
  gleich("Gewöhnliche Verteilung: Zentrum, Breite, Spitze", [runde(c.fit.mu), runde(c.fit.sigma), runde(c.fit.a)], [24.1, 7.4, 5.8]);
  gleich("Normalverteilung bei 0 und 1,96", [Math.round(R.normalSumme(0) * 1e4) / 1e4, Math.round(R.normalSumme(1.96) * 1e4) / 1e4], [0.5, 0.975]);
}

// ----- Rundung eines Schnitts zur Note -----
gleich("ganze Noten 1,49", R.alsNote(1.49, R.RUNDUNG_GANZ), "1");
gleich("ganze Noten 1,50", R.alsNote(1.5, R.RUNDUNG_GANZ), "2");
gleich("ganze Noten 4,49", R.alsNote(4.49, R.RUNDUNG_GANZ), "4");
gleich("ganze Noten 5,50", R.alsNote(5.5, R.RUNDUNG_GANZ), "6");
gleich("mit Tendenz 1,60", R.alsNote(1.6, R.RUNDUNG_DRITTEL), "2+");
gleich("mit Tendenz 2,00", R.alsNote(2.0, R.RUNDUNG_DRITTEL), "2");
gleich("mit Tendenz 2,20", R.alsNote(2.2, R.RUNDUNG_DRITTEL), "2−");
gleich("Notenwert 2+", R.notenWert("2+"), 2 - 1 / 3);
gleich("Notenwert 3−", R.notenWert("3−"), 3 + 1 / 3);

// ----- Ein kleiner Kurs mit zwei Quartalen -----
const P = (a, b) => [{ id: "a", name: "Abel, Anna", klasse: "8a", punkte: "10", note: a }, ...(b == null ? [] : [{ id: "b", name: "Berg, Ben", klasse: "8a", punkte: "5", note: b }])];
const kurs = () => ({
  id: "k", name: "Mathe 8", schueler: [{ id: "a", name: "Abel, Anna", klasse: "8a" }, { id: "b", name: "Berg, Ben", klasse: "8a" }],
  arbeiten: [{ id: "a1", arbeit: "KA 1", datum: "2026-10-05", punkte: P("2", "4") }, { id: "a2", arbeit: "KA 2", datum: "2026-12-14", punkte: P("3", "5") }],
  tests: [{ id: "t1", arbeit: "Test 1", datum: "2026-10-10", punkte: P("3", null) }],
  mitarbeit: [
    { datum: "2026-09-01", werte: { a: "+", b: "−" } }, { datum: "2026-09-08", werte: { a: "+", b: "−" } },
    { datum: "2026-09-15", werte: { a: "o", b: "o" } }, { datum: "2026-09-22", werte: { a: "−", b: "f" } },
    { datum: "2026-11-10", werte: { a: "+", b: "o" } }, { datum: "2026-11-17", werte: { a: "+", b: "o" } },
  ],
  mappe: [{ id: "m1", titel: "Mappe", datum: "2026-10-20", noten: { a: "1", b: "5" } }],
  berichtigung: [{ id: "b1", titel: "Berichtigung KA 1", datum: "2026-10-25", ab: { a: true } }],
  zeitraum: {},
});
const SL = { arbeiten: 50, tests: 20, mitarbeit: 20, mappe: 10 };
const Q1 = { id: "q1", titel: "Quartal 1", von: "2026-08-01", bis: "2026-11-02", schluessel: SL, berichtigung: 5 };
const Q2 = { id: "q2", titel: "Quartal 2", von: "2026-11-03", bis: "2027-01-31", schluessel: SL, berichtigung: 5 };
const HJ = { id: "hj", titel: "Halbjahr", von: "2026-08-01", bis: "2027-01-31", schluessel: SL, berichtigung: 5 };
const o = { wert: { plus: 1, o: 3, minus: 5 }, mitTendenz: false, endSechs: false };
const zeile = (D, id) => D.zeilen.find((z) => z.s.id === id);

{
  const D = R.zeitraumBerechnen(kurs(), Q1, {}, o), a = zeile(D, "a"), b = zeile(D, "b");
  // Anna: Mitarbeit (1 + 1 + 3 + 5) / 4 = 2,5, gerundet 3. Basis (50·2 + 20·3 + 20·3 + 10·1) / 100 = 2,30. Eine Berichtigung: 0,95 · 2,30 + 0,05 = 2,235
  gleich("Q1 Anna Mitarbeit Vorschlag", a.mitVorschlag, "3");
  gleich("Q1 Anna Basis", a.endBasis, 2.3);
  gleich("Q1 Anna Endwert", a.endWert, 2.235);
  gleich("Q1 Anna Endnote", a.endnote, "2");
  // Ben: kein Test, also 50, 20 und 10 von 80. Mitarbeit (5 + 5 + 3) / 3 = 4,33, gerundet 4, einmal gefehlt. (50·4 + 20·4 + 10·5) / 80 = 4,125
  gleich("Q1 Ben fehlt", b.fehlt, 1);
  gleich("Q1 Ben Mitarbeit Vorschlag", b.mitVorschlag, "4");
  gleich("Q1 Ben Endwert", b.endWert, 4.125);
  gleich("Q1 Ben Endnote", b.endnote, "4");
}
{
  const D = R.zeitraumBerechnen(kurs(), Q2, {}, o);
  // Im zweiten Quartal gibt es nur Arbeit und Mitarbeit: 50 und 20 von 70. Anna (50·3 + 20·1) / 70, Ben (50·5 + 20·3) / 70
  gleich("Q2 Anna Endwert", zeile(D, "a").endWert, 170 / 70);
  gleich("Q2 Ben Endwert", zeile(D, "b").endWert, 310 / 70);
  gleich("Q2 Anteile", [D.anteile.arbeiten, D.anteile.tests, D.anteile.mitarbeit, D.anteile.mappe].map((x) => Math.round(x * 1000) / 1000), [0.714, 0, 0.286, 0]);
}
{
  // Ganzes Halbjahr als ein Zeitraum. Anna: Arbeiten 2,5, Test 3, Mitarbeit (1+1+3+5+1+1) / 6 = 2, Abgabe 1. Basis 2,35, mit Berichtigung 2,2825
  const D = R.zeitraumBerechnen(kurs(), HJ, {}, o);
  gleich("Halbjahr Anna Endwert", zeile(D, "a").endWert, 2.2825);
}
{
  // Eigene Noten: eigene Mitarbeitsnote 1 statt Vorschlag 3. Basis (100 + 60 + 20 + 10) / 100 = 1,90, mit Berichtigung 1,855. Eigene Endnote geht vor
  const D = R.zeitraumBerechnen(kurs(), Q1, { mitarbeit: { a: "1" }, note: { b: "3" } }, o);
  gleich("Q1 Anna eigene Mitarbeit", zeile(D, "a").endWert, 1.855);
  gleich("Q1 Ben eigene Endnote", zeile(D, "b").endnote, "3");
  gleich("Q1 Ben Vorschlag bleibt", zeile(D, "b").endVorschlag, "4");
}
{
  // Eigener Schlüssel des Kurses: 50 Arbeiten, 50 Mitarbeit. Anna (50·2 + 50·3) / 100 = 2,5, mit Berichtigung 2,425
  const k = kurs();
  k.zeitraum.q1 = { schluessel: { arbeiten: 50, tests: 0, mitarbeit: 50, mappe: 0 } };
  gleich("Schlüssel je Kurs greift", R.zeitraumFuerKurs(k, Q1).schluessel, { arbeiten: 50, tests: 0, mitarbeit: 50, mappe: 0 });
  gleich("Ohne eigenen Schlüssel gilt der Zeitraum", R.zeitraumFuerKurs(kurs(), Q1), Q1);
  const D = R.kursBerechnen(k, Q1, [Q1, Q2], () => ({}), o);
  gleich("Schlüssel je Kurs Anna Endwert", zeile(D, "a").endWert, 2.425);
}
{
  // Rolling Average
  gleich("Fenster Woche", R.fensterAnfang("2026-12-16", "woche", "2026-08-01"), "2026-12-10");
  gleich("Fenster Monat", R.fensterAnfang("2026-12-16", "monat", "2026-08-01"), "2026-11-17");
  gleich("Fenster Monat am 31.3.", R.fensterAnfang("2026-03-31", "monat", ""), "2026-03-01");
  gleich("Fenster nie vor dem Zeitraum", R.fensterAnfang("2026-08-03", "woche", "2026-08-01"), "2026-08-01");
  gleich("Fenster gesamt", R.fensterAnfang("2026-12-16", "gesamt", "2026-08-01"), "2026-08-01");
  // Woche bis 15.9.: nur die Stunde vom 15.9. mit o, also 3. Woche bis 8.9.: nur +, also 1
  const am = (tag) => zeile(R.zeitraumBerechnen(kurs(), { ...Q1, von: R.fensterAnfang(tag, "woche", Q1.von), bis: tag }, {}, o), "a").endWert;
  gleich("Rolling Average Woche bis 15.9.", am("2026-09-15"), 3);
  gleich("Rolling Average Woche bis 8.9.", am("2026-09-08"), 1);
}
{
  // Mittel aus Zeiträumen
  const liste = [Q1, Q2], eig = () => ({});
  const MN = { id: "m", titel: "Halbjahr", schluessel: SL, mittelAus: ["q1", "q2"], mittelArt: "noten" }, MW = { ...MN, mittelArt: "werte" };
  gleich("Spanne des Mittels", R.zeitraumSpanne(MN, liste), { von: "2026-08-01", bis: "2027-01-31" });
  let D = R.kursBerechnen(kurs(), MN, liste, eig, o);
  // Aus den Noten: Anna (2 + 2) / 2, Ben (4 + 4) / 2
  gleich("Mittel aus Noten Anna", zeile(D, "a").endWert, 2);
  gleich("Mittel aus Noten Ben", zeile(D, "b").endnote, "4");
  gleich("Mittel Teile Anna", zeile(D, "a").mittelTeile.map((t) => t.note), ["2", "2"]);
  D = R.kursBerechnen(kurs(), MW, liste, eig, o);
  // Aus den ungerundeten Werten: Anna (2,235 + 170/70) / 2, Ben (4,125 + 310/70) / 2
  gleich("Mittel aus Werten Anna", zeile(D, "a").endWert, (2.235 + 170 / 70) / 2);
  gleich("Mittel aus Werten Ben", zeile(D, "b").endWert, (4.125 + 310 / 70) / 2);
  // Eigene Endnote 1 im ersten Quartal zählt im Mittel mit: Noten (1 + 2) / 2 = 1,5, also 2. Werte (1 + 170/70) / 2
  const eigQ = (T) => (T.id === "q1" ? { note: { a: "1" } } : {});
  gleich("Mittel aus Noten mit eigener Note", zeile(R.kursBerechnen(kurs(), MN, liste, eigQ, o), "a").endWert, 1.5);
  gleich("Mittel aus Noten mit eigener Note gerundet", zeile(R.kursBerechnen(kurs(), MN, liste, eigQ, o), "a").endnote, "2");
  gleich("Mittel aus Werten mit eigener Note", zeile(R.kursBerechnen(kurs(), MW, liste, eigQ, o), "a").endWert, (1 + 170 / 70) / 2);
  // Eigene Endnote im Mittel selbst geht vor
  gleich("Eigene Endnote im Mittel", zeile(R.kursBerechnen(kurs(), MN, liste, (T) => (T.id === "m" ? { note: { a: "3" } } : {}), o), "a").endnote, "3");
  // Stichtag vor dem zweiten Quartal: nur das erste zählt
  D = R.kursBerechnen(kurs(), MW, liste, eig, o, (T) => (T.von > "2026-10-31" ? null : { ...T, bis: "2026-10-31" }));
  gleich("Mittel bis zum Stichtag", zeile(D, "a").endWert, 2.235);
}

// ----- Mitarbeit mit Fehlstunden: entschuldigt zählt nicht, unentschuldigt zählt als 6 -----
{
  const Zf = { id: "zf", von: "2026-09-01", bis: "2026-09-30", schluessel: { arbeiten: 0, tests: 0, mitarbeit: 100, mappe: 0 }, berichtigung: 0 };
  const tag = (i) => `2026-09-${String(i + 1).padStart(2, "0")}`;
  // 15 Stunden. a: 5 mal o, 10 entschuldigt. b: 5 mal o, 10 unentschuldigt. c: 5 mal o, 6 entschuldigt, 4 unentschuldigt
  const k = { id: "kf", name: "Fehlen", schueler: ["a", "b", "c"].map((id) => ({ id, name: id, klasse: "" })), arbeiten: [], tests: [], mappe: [], berichtigung: [],
    mitarbeit: Array.from({ length: 15 }, (_, i) => ({ datum: tag(i), werte: { a: i < 5 ? "o" : "f", b: i < 5 ? "o" : "u", c: i < 5 ? "o" : i < 11 ? "f" : "u" } })) };
  const D = R.zeitraumBerechnen(k, Zf, {}, o);
  const z = (id) => D.zeilen.find((x) => x.s.id === id);
  gleich("Entschuldigt gefehlt zählt nicht: 5 mal o", z("a").werte.mitarbeit, 3);
  gleich("Unentschuldigt als 6: (5·3 + 10·6) / 15", z("b").werte.mitarbeit, 5);
  gleich("Gemischt: (5·3 + 4·6) / 9, gerundet", z("c").mitVorschlag, "4");
  gleich("Zählung der Fehlstunden", [z("a").fehlt, z("a").unent, z("b").fehlt, z("b").unent, z("c").fehlt, z("c").unent], [10, 0, 0, 10, 6, 4]);
  // Eigener Wert für unentschuldigt aus den Einstellungen: (5·3 + 10·5) / 15 = 4,33, gerundet 4
  const D5 = R.zeitraumBerechnen(k, Zf, {}, { ...o, wert: { ...o.wert, unent: 5 } });
  gleich("Unentschuldigt mit eigenem Wert 5", D5.zeilen.find((x) => x.s.id === "b").mitVorschlag, "4");
}

// ----- Fassung: Der Name des Offline-Speichers muss zur Startseite passen, sonst richtet der Browser die Fassung nicht ein -----
{
  const sw = fs.readFileSync(path.join(ordner, "sw.js"), "utf8");
  const name = (/const CACHE = "notenauswertung-([0-9a-f]{10})";/.exec(sw) || [])[1];
  gleich("Offline-Speicher passt zur Startseite", name, crypto.createHash("sha1").update(seite).digest("hex").slice(0, 10));
  gleich("Fassung hat Datum und Uhrzeit", /const STAND = "\d{2}\.\d{2}\.\d{4} \d{2}:\d{2}";/.test(seite.toString("utf8")), true);
}

console.log(fehler ? `${fehler} von ${anzahl} Prüfungen falsch.` : `Alle ${anzahl} Prüfungen stimmen.`);
process.exit(fehler ? 1 : 0);
