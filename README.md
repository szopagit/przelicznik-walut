# przelicznik-walut

Wtyczka do Chrome „Kwota na PLN”: zaznacz na stronie kwotę w obcej walucie, a w dymku zobaczysz ją w złotówkach po średnim kursie NBP.

![Dymek z kwotą w PLN (przykładowy kurs)](docs/podglad.png)

## Instalacja

1. Pobierz kod: **Code → Download ZIP** i rozpakuj go w miejscu, gdzie folder zostanie na stałe.
2. Otwórz `chrome://extensions` i włącz **Tryb dewelopera**.
3. Kliknij **Załaduj rozpakowane** i wskaż folder z plikiem `manifest.json`.
4. Odśwież karty otwarte przed instalacją.

## Co rozpoznaje

- `$1,299.99`, `1 299,99 €`, `EUR 50`, `$1.2 billion`, `5 mln dolarów`, `100 koron czeskich`
- samą liczbę, jeśli waluta stoi tuż obok
- do 5 kwot w jednym zaznaczeniu

## Ograniczenia

- Kurs jest średni (tabele A i B NBP), więc bank lub karta policzy inaczej.
- Symbole `$`, `kr` i `¥` są rozstrzygane po domenie strony (domyślnie USD, SEK, JPY).
- `1.299` i `1,299` oznaczają 1299.
- Nie obsługuje kryptowalut i części rzadkich walut.

## Prywatność

Zaznaczony tekst nie opuszcza przeglądarki, a pola haseł są pomijane. Wtyczka łączy się tylko z `api.nbp.pl` po tabele kursów. Pełna treść: [polityka prywatności](PRIVACY.md).

## Testy

```sh
node tests/parser.test.js
```
