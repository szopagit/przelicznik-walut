# Polityka prywatności: Kwota na PLN – przelicznik walut

Ostatnia aktualizacja: 26.12.2026

**Wtyczka nie zbiera, nie wysyła i nie sprzedaje żadnych danych użytkownika.**

- **Zaznaczony tekst.** Gdy zaznaczysz tekst na stronie, wtyczka sprawdza, czy jest w nim kwota w obcej walucie. Jeśli zaznaczysz samą liczbę, czyta też krótki fragment tekstu tuż obok, żeby znaleźć walutę. Bierze też pod uwagę domenę strony, żeby rozróżnić np. dolary amerykańskie i kanadyjskie. Wszystko dzieje się w przeglądarce, nic z tego nie jest zapisywane ani nigdzie wysyłane. Pola haseł są pomijane.
- **Kursy walut.** Wtyczka pobiera publiczne tabele kursów z `api.nbp.pl`. Zapytanie nie zawiera zaznaczonego tekstu ani adresu odwiedzanej strony. Jak przy każdym połączeniu internetowym, serwer NBP widzi adres IP.
- **Pamięć lokalna.** W przeglądarce zapisywane są tylko pobrane kursy i czas ich pobrania. Znikają po odinstalowaniu wtyczki.
- **Brak śledzenia.** Wtyczka nie ma kont, reklam, statystyk ani zewnętrznych skryptów.

Wtyczka nie jest powiązana z Narodowym Bankiem Polskim.

Kontakt: [zgłoszenia na GitHubie](https://github.com/szopagit/przelicznik-walut/issues)

## English summary

The extension does not collect, transmit or sell any user data. Selected text, a short piece of adjacent text and the site's domain are processed locally to detect an amount and its currency, and are never stored or sent. Password fields are skipped. The only network requests go to `api.nbp.pl` to download public exchange rates, which are cached locally.
