# GrantCheck

GrantCheck porovná dokument s podmínkami a dokument s podáním. U každé podmínky navrhne stav `splněno`, `částečně`, `chybí`, nebo `nejasné` a připojí citaci.

## Problém

Kontrola žádosti proti výzvě často končí tabulkou bez zdroje. Čtenář pak neví, která věta v PDF tvrzení drží. GrantCheck drží u každého řádku dokument, stranu, odstavec a přesnou větu. Stav `splněno` bez citace aplikace neuloží.

## Postup

1. Nahrajte PDF s podmínkami a PDF s podáním, nebo otevřete jedno ze dvou připravených dem.
2. Aplikace z textu podmínek vytáhne věty s povinností nebo možností.
3. Ke každé podmínce dohledá nejbližší větu v podání a navrhne stav.
4. Otevřete citaci, pak řádek potvrďte, nebo stav opravte.
5. CSV nebo XLSX stáhnete až po revizi všech řádků.

Stejný kód běží na grantovém demu i na demu s pojistnými podmínkami. Názvy dokumentů a popisky dem jsou v datech, pravidla kontroly jsou společná.

Nic se neoznačí jako hotové, dokud řádek nepotvrdíte nebo neopravíte. Přihlášení aplikace nemá.

## Jak aplikaci spustit

Potřebujete Node.js 22 nebo novější.

```bash
npm install
npm test
npm run dev
```

Vývojový server poslouchá na `http://localhost:4173`.

Produkční sestavení:

```bash
npm run build
npm run preview
```

## Jak přidat další sadu dokumentů

1. Připravte dvě textová PDF. Jedno nese podmínky, druhé podání.
2. Věty s podmínkou pište tak, aby obsahovaly slovo jako `musí`, `může`, `must`, nebo `shall`.
3. Soubory uložte do `public/demo/`.
4. Do `src/data/demo-packs.ts` přidejte objekt se stejným tvarem jako stávající sady. Vyplňte `id`, popisky a cesty k PDF.
5. Spusťte `npm run dev` a sadu otevřete z úvodní obrazovky.

Kontrolní pravidla kvůli nové sadě neměňte. Pokud extrakce nenajde podmínky, upravte formulace v PDF.

Ukázková PDF znovu sestavíte příkazem `npm run generate:demos`. Skript vloží systémové písmo Arial Unicode.

## Licence

MIT. Text licence je v souboru `LICENSE`.
