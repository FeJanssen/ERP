# ERP System - Auftragsmanagement

Eine einfache Webanwendung zur Verwaltung von Angeboten, Auftragsbestätigungen und Rechnungen.

## Funktionen

- ✅ Kundenverwaltung mit vollständigen Kontaktdaten
- ✅ Stufenweiser Workflow: Angebot → Auftragsbestätigung → Rechnung → Abgeschlossen
- ✅ Übersichtliche Darstellung aller Kunden mit aktueller Phase
- ✅ Filterung nach Phasen
- ✅ Positionsverwaltung mit automatischer Berechnung
- ✅ Lokale Datenspeicherung (localStorage)
- ✅ Responsive Design

## Workflow

1. **Angebot erstellen**: Neuen Kunden anlegen und erste Daten erfassen
2. **Auftragsbestätigung**: Auftrag bestätigen und zur nächsten Phase verschieben
3. **Rechnung**: Rechnung erstellen basierend auf der Vorlage
4. **Abgeschlossen**: Auftrag abschließen

## Installation

1. Öffnen Sie die Datei `index.html` in einem modernen Webbrowser
2. Keine weitere Installation erforderlich!

## Verwendung

### Neuen Auftrag anlegen
1. Klicken Sie auf "+ Neuer Kunde/Auftrag"
2. Füllen Sie alle Kundendaten aus
3. Fügen Sie Positionen hinzu
4. Klicken Sie auf "Speichern & Angebot erstellen"

### Auftrag verwalten
1. Klicken Sie auf "Verwalten" beim gewünschten Auftrag
2. Wählen Sie eine Aktion:
   - **Details anzeigen**: Vollständige Auftragsinformationen
   - **Dokument generieren**: Erstellt PDF basierend auf der Phase
   - **Nächste Phase**: Verschiebt den Auftrag zur nächsten Phase
   - **Auftrag löschen**: Entfernt den Auftrag

### Vorlagen

- **Logo**: `mock/Logoohneschrift.png`
- **Rechnungsvorlage**: `mock/Rechnung.dotx`

## Technologie

- Reines HTML, CSS und JavaScript
- Keine externen Abhängigkeiten
- Daten werden lokal im Browser gespeichert

## Hinweise

- Die Daten werden im Browser-localStorage gespeichert
- Beim Löschen der Browser-Daten gehen auch die Aufträge verloren
- Für Produktiveinsatz sollte eine Datenbank-Anbindung implementiert werden
