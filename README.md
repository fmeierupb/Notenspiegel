# Notenauswertung

Notenspiegel, Notenliste und Word-Export für Klassenarbeiten, dazu Tests, Abgaben und Mitarbeit pro Stunde und eine Übersicht mit Endnote nach eigenem Schlüssel und Statistik für frei wählbare Zeiträume. Läuft komplett im Browser.

Seite: https://fmeierupb.github.io/Notenspiegel/

## Daten

Namen, Klassen, Kurse, im Kurs gespeicherte Arbeiten und Tests (Punkte und Noten), Abgaben, Mitarbeit, Zeiträume, Noten der Übersicht und die laufenden Eingaben stehen im Browserspeicher des Geräts und werden nirgendwohin übertragen. Eine Arbeit oder ein Test wird mit „Im Kurs speichern“ im Kurs gespeichert, auch unfertig, und lässt sich dort wieder laden oder löschen. Eine Backup-Datei ist eine mit Passwort verschlüsselte Kopie aller Kurse (AES-256-GCM, Schlüssel per PBKDF2-SHA256), die man selbst erstellt und ablegt. Auf Wunsch öffnet sich das Tool nur nach Fingerabdruck, Face ID oder Gerätecode, über einen Passkey für diese Seite. Die Seite verbietet sich per Content Security Policy jede ausgehende Verbindung (`connect-src 'none'`). Der Service Worker lädt nur die Programmdateien dieser Seite für den Offline-Betrieb.

In den Einstellungen lässt sich die Verschlüsselung auf dem Gerät einschalten. Dann liegen Kurse, Noten, laufende Eingaben, Fotos und die Stände nur noch mit AES-256 verschlüsselt im Browserspeicher. Geöffnet wird mit einem Passwort, auf passenden Geräten zusätzlich mit Face ID, Fingerabdruck oder Gerätecode. Das Passwort wird nirgends gespeichert.

## Enthaltener Fremdcode

pdf.js 3.11.174 der Mozilla Foundation, Apache-Lizenz 2.0, zum Lesen von PDF-Listen.

## Mitarbeit und Fehlstunden

Jedes Zeichen einer Stunde zählt als eine Note, die Mitarbeitsnote ist der Schnitt daraus. Wer fehlt, zählt in dieser Stunde nicht. Mit dem Knopf „!“ neben „fehlt“ ist die Stunde unentschuldigt und zählt als 6. In der Schülerkarte schaltet ein Tipp auf ein x zwischen entschuldigt und unentschuldigt um. Der Wert lässt sich in den Einstellungen ändern.

## Prüfung der Rechnung

`node pruefung/pruefen.js` rechnet feste, von Hand nachgerechnete Beispiele durch (Notenspiegel, Rundung, Endnote, Berichtigung, Rolling Average, Schlüssel je Kurs, Mittel aus Zeiträumen) und prüft, dass der Name des Offline-Speichers in `sw.js` zur Startseite passt. Die Datei gehört nicht zum Tool und wird nicht offline vorgehalten.
