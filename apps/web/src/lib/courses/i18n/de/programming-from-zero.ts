import type { CourseTranslation } from "../types";

export const translation: CourseTranslation = {
  title: "Programmieren & Smart Contracts von null an",
  description:
    "Starte ohne jede Vorerfahrung. Lerne Zustandsvariablen, Funktionen, Parameter, sichere Arithmetik und deinen ersten persistenten Contract-Speicher kennen.",
  difficulty: "Stufe 0: Absoluter Einsteiger",
  modules: {
    "mod-variables-state": {
      title: "Modul 1: Variablen, Zustand & Persistenz",
      summary:
        "Verstehe, wie sich persistenter Contract-Speicher vom flüchtigen Speicher einer Funktion unterscheidet.",
      quiz: {
        prompt: "Warum verwenden Getter-Funktionen in Solidity den Modifier `view`?",
        options: [
          "Sie dürfen den Speicher ändern, ohne Gas zu bezahlen",
          "Sie versprechen, den On-Chain-Zustand nicht zu ändern, und können off-chain ohne Transaktion aufgerufen werden",
          "Sie lösen bei jedem Lesen automatisch ein Event aus",
        ],
        explanation:
          "`view`-Funktionen lesen den Zustand, ohne in den Speicher zu schreiben, sodass RPC-Aufrufe sie off-chain kostenlos ausführen können.",
      },
      lessons: [
        {
          title: "Was ist eine Zustandsvariable?",
          explain: [
            "Ein Smart Contract ist ein Programm, das auf einer Blockchain gespeichert ist. Eine Zustandsvariable ist ein Wert, den der Contract zwischen den Aufrufen behält. Du deklarierst sie auf der obersten Ebene des Contracts, außerhalb jeder Funktion, und sie liegt im Speicher des Contracts auf der Chain.",
            "Eine Variable, die innerhalb einer Funktion deklariert wird, ist etwas anderes. Sie existiert nur, während die Funktion läuft, und wird danach verworfen.",
            "Zustandsvariablen sind das Langzeitgedächtnis des Contracts: Guthaben, Eigentümer und Einstellungen liegen alle dort. In sie zu schreiben kostet Gas, die Gebühr für das Ausführen von Code auf der Chain, also speichere nur, was du brauchst.",
          ],
          exampleCaption:
            "Die Variable count bleibt zwischen den Aufrufen erhalten, während next nur innerhalb eines Aufrufs existiert.",
          keyPoints: [
            "Zustandsvariablen werden außerhalb von Funktionen deklariert und bleiben auf der Chain erhalten.",
            "Lokale Variablen leben nur für die Dauer eines Funktionsaufrufs.",
            "In den Speicher zu schreiben kostet Gas, halte gespeicherte Daten also klein.",
          ],
        },
        {
          title: "Zustand mit view-Gettern lesen vs. mit Settern ändern",
          explain: [
            "Ein Getter ist eine Funktion, die einen gespeicherten Wert zurückgibt. In Solidity markierst du ihn mit view, also dem Versprechen, dass er den Zustand liest, aber niemals ändert. Weil sich nichts ändert, kann eine App ihn kostenlos direkt auf einem Node aufrufen, ohne eine Transaktion zu senden.",
            "Ein Setter ist eine Funktion, die einen gespeicherten Wert ändert. Eine Änderung muss vom gesamten Netzwerk festgehalten werden, deshalb braucht sie eine Transaktion, kostet Gas und wird erst wirksam, wenn die Transaktion in einen Block aufgenommen wurde. Beide Arten zu trennen macht klar, welche Aufrufe kostenlose Lesezugriffe sind und welche den Contract verändern.",
          ],
          exampleCaption: "Eine Funktion liest die gespeicherte Zahl, die andere ersetzt sie.",
          keyPoints: [
            "Eine view-Funktion liest den Zustand und kann ihn nicht ändern.",
            "Lesen geht off-chain kostenlos; Schreiben braucht eine Transaktion und Gas.",
            "Wenn du eine Variable als public markierst, erzeugt Solidity automatisch einen Getter dafür.",
          ],
        },
        {
          title: "Events bei Zustandsänderungen auslösen",
          explain: [
            "Ein Event ist ein Log-Eintrag, den ein Contract während einer Transaktion schreibt. Events werden im Protokoll der Transaktion gespeichert, nicht im Speicher des Contracts, und sind deshalb günstig zu schreiben. Contracts können sie nicht wieder auslesen. Sie sind für die Außenwelt da.",
            "Apps, Wallets und Indexer (Dienste, die aus Chain-Daten durchsuchbare Datenbanken aufbauen) lauschen auf Events, um zu erfahren, was passiert ist, ohne jede Variable neu zu lesen. Eine gute Angewohnheit ist, bei jeder wichtigen Zustandsänderung ein Event auszulösen und darin sowohl anzugeben, wer die Änderung vorgenommen hat, als auch den neuen Wert. Wenn du ein Feld als indexed markierst, können Empfänger danach filtern.",
          ],
          exampleCaption:
            "Jeder Aufruf von set hinterlässt einen Log-Eintrag, auf den Apps lauschen können.",
          keyPoints: [
            "Events sind Logs für Leser außerhalb der Chain; Contracts können sie nicht lesen.",
            "Löse ein Event aus, wann immer sich wichtiger Zustand ändert.",
            "Indizierte Felder können zum Filtern von Events genutzt werden.",
          ],
        },
      ],
    },
    "mod-functions-control": {
      title: "Modul 2: Funktionen, Parameter & Grenzen",
      summary:
        "Schreibe pure-Funktionen, prüfe Eingaben und sichere dich gegen Underflow und Division durch null ab.",
      quiz: {
        prompt: "Was passiert in Solidity 0.8+, wenn du `5 - 10` mit `uint256` ohne Absicherung berechnest?",
        options: [
          "Der Wert läuft stillschweigend auf type(uint256).max - 4 über",
          "Das Ergebnis ist 0",
          "Der Aufruf wird mit einem Arithmetik-Underflow-Panic abgebrochen (oder mit einem Custom Error, falls vorher geprüft wird)",
        ],
        explanation:
          "Solidity 0.8+ rechnet standardmäßig mit Überlaufprüfung und bricht bei Underflow oder Overflow mit einem Revert ab.",
      },
      lessons: [
        {
          title: "Funktionsparameter und Rückgabewerte",
          explain: [
            "Eine Funktion nimmt Eingaben entgegen, die Parameter heißen, und kann Ausgaben zurückliefern, die Rückgabewerte heißen. In Solidity hat jeder Parameter und jeder Rückgabewert einen deklarierten Typ, etwa uint256 für eine ganze Zahl, die nie negativ ist.",
            "Eine Funktion, die nur mit ihren Eingaben arbeitet und den Contract-Zustand weder liest noch schreibt, wird als pure markiert. Pure-Funktionen lassen sich leicht testen, weil dieselben Eingaben immer dieselbe Ausgabe liefern.",
            "Solidity kennt keine Brüche. Beim Teilen zweier ganzer Zahlen fällt der Rest weg, 7 geteilt durch 2 ergibt also 3. Eine Division durch null bricht den Aufruf mit einem Fehler ab.",
          ],
          exampleCaption: "Zwei pure-Funktionen, von denen eine zwei benannte Werte zurückgibt.",
          keyPoints: [
            "Parameter und Rückgabewerte haben immer explizite Typen.",
            "Eine pure-Funktion rührt keinen Contract-Zustand an.",
            "Die Ganzzahldivision rundet ab, und eine Division durch null führt zum Revert.",
          ],
        },
        {
          title: "Custom Errors für ungültige Eingaben",
          explain: [
            "Wenn eine Funktion eine Eingabe erhält, die sie nicht akzeptieren kann, sollte sie einen Revert auslösen. Ein Revert stoppt den Aufruf und macht alle bisherigen Änderungen rückgängig, als hätte die Transaktion nie stattgefunden. Der Aufrufer bezahlt trotzdem das bis dahin verbrauchte Gas.",
            "Ein Custom Error ist ein benannter Grund für den Revert. Du deklarierst ihn einmal mit dem Schlüsselwort error und löst ihn mit revert aus. Custom Errors können Werte mitgeben, die dem Aufrufer genau zeigen, was schiefgelaufen ist, und sie kosten weniger Gas als lange Textmeldungen. Prüfe Eingaben am Anfang der Funktion, bevor du irgendetwas änderst.",
          ],
          exampleCaption:
            "Ungültige Eingaben werden mit einem benannten Fehler abgewiesen, bevor gerechnet wird.",
          keyPoints: [
            "Ein Revert macht alle Zustandsänderungen des Aufrufs rückgängig.",
            "Custom Errors haben Namen, können Daten tragen und sind günstiger als Textmeldungen.",
            "Prüfe zuerst die Eingaben und erledige dann die Arbeit.",
          ],
        },
        {
          title: "Grenzen für Zähler und Register durchsetzen",
          explain: [
            "Eine Grenze ist ein Limit, innerhalb dessen ein Wert bleiben muss, etwa bei einem Zähler, der nie über ein Maximum steigen oder unter null fallen darf. Seit Solidity 0.8 löst die Sprache bereits einen Revert aus, wenn eine Zahl den Bereich ihres Typs über- oder unterschreitet, aber deine eigenen Limits sind meist viel enger als die des Typs.",
            "Prüfe die Grenze, bevor du schreibst. Würde der neue Wert die Regel verletzen, brich mit einem klaren Fehler ab. Dieselbe Idee gilt für ein Register, also eine gespeicherte Liste von Einträgen: Weise leere Namen, Duplikate und Einträge jenseits der Größenbegrenzung ab. Diese Prüfungen halten den gespeicherten Zustand gültig, egal wer den Contract aufruft.",
          ],
          exampleCaption: "Der Zähler kann den Bereich 0 bis 10 nie verlassen.",
          keyPoints: [
            "Solidity 0.8 und neuer löst bei Overflow und Underflow standardmäßig einen Revert aus.",
            "Setze eigene Limits mit expliziten Prüfungen und klaren Fehlern durch.",
            "Prüfe vor dem Schreiben, damit der gespeicherte Zustand immer gültig ist.",
          ],
        },
      ],
    },
  },
};
