# Пратеници: where `data/mps.csv` comes from

The 120 members of the Assembly (Собрание) elected in 2024, for the term 2024 – 2028. Checked on
**2026-11-30**. `pnpm mps:import` writes this file to the `mps` table. The maintainer reviews the
file before it is imported, and again whenever a seat changes hands.

## What the file holds

Four columns, and nothing else about a person (no date of birth, no email address, no photo, no
phone: the sources have some of them, and they are not taken).

| Column         | Value                                                                                                                                                            |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`           | The member's `UserId` in the Assembly's open data: the id in the profile address on sobranie.mk (`user-details.nspx?param=<id>`) and the `uuid` on pratenici.mk. |
| `name`         | `FullName` exactly as the Assembly lists it.                                                                                                                     |
| `party`        | The **parliamentary group** the member belongs to, as sobranie.mk lists it (below). A member of no group: `Без пратеничка група`.                                |
| `constituency` | `ИЕ 1` … `ИЕ 6`: the electoral unit (изборна единица) of the Assembly's roster.                                                                                  |

The file is sorted by `party`, then `name`, in Macedonian collation. The page and the CSV
download sort the same way, from the database.

## Sources used

1. **The roster**, from the Assembly's open data portal (CKAN):
   `https://opendata.sobranie.mk/dataset/pratenici-2024-2028`, resource
   `https://opendata.sobranie.mk/dataset/527acfde-d395-433c-b8eb-148fb3b7ecea/resource/ab7747cf-21a7-4375-806c-eee7be954407/download/pratenici-2024-2028.json`
   (the portal lists it as modified 2026-11-29 00:31 UTC). 120 records, each with `UserId`,
   `FullName`, `PoliticalPartyTitle` (the party the member was elected from), `Constituency`
   (`1` to `6`), `Structure` (`2024 - 2028`).
2. **The parliamentary groups**, from the Assembly's own site: `https://www.sobranie.mk/pratenichki-grupi.nspx`
   (the list) and `https://www.sobranie.mk/detali-na-pratenicka-grupa.nspx?groupId=<id>` (each
   group, with its members). The pages are an Angular app that reads the site's public JSON
   service (`POST https://www.sobranie.mk/Routing/MakePostRequest`: `GetAllParliamentaryGroups`
   for the structure `5e00dbd6-ca3c-4d97-b748-f792b2fa3473`, which is the current one (2024 –
   2028), then `/GetParliamentaryGroupDetails` for each of the six groups); the data was read from
   there because the pages themselves are empty without a browser.
3. **The cross-check**, `https://pratenici.mk/profile` (the page's data holds 120 profiles with
   `uuid`, `name` and `party`), with `https://pratenici.mk/methodology`, which says its list is the
   Assembly's active composition, exactly 120 members, from the register at
   `kancelarii.sobranie.mk`, linked by the same id.

## How it was checked

- **120 of 120 rows matched across the roster (1) and pratenici.mk (3)**: the same 120 ids, and for
  every id the name is identical character for character. No id appears twice and no name appears
  twice.
- **108 of 120 rows matched a group (2)**: every member of the six groups is in the roster by id with
  the identical name, no member is in two groups, and each group has as many members as it declares
  (`NumberOfDeputies`).
- Each group's members belong to parties that fit its name (the table under "Parties inside each
  group"), which is a plausibility check, not proof: neither source says which party a group is
  "of".
- The constituency is in the roster only (pratenici.mk does not list it), 20 members in each of the
  six units, which is what the Assembly's structure is. It was not checked against a second source.

## The groups (the import test reads this table: every `party` in the file is one of these labels, with this count)

| `party` in the file               | Name on sobranie.mk                                               | MPs |
| --------------------------------- | ----------------------------------------------------------------- | --- |
| Без пратеничка група              | (no group)                                                        | 12  |
| ВЛЕН                              | Пратеничка група на коалицијата ВЛЕН                              | 10  |
| Движење ЗНАМ - За наша Македонија | Пратеничка група на партијата „Движење ЗНАМ - За наша Македонија“ | 5   |
| Европски фронт                    | Пратеничка група на Коалицијата Европски фронт                    | 11  |
| За европска иднина                | Пратеничка група на Коалицијата „За европска иднина“              | 18  |
| Левица                            | Пратеничка група на партијата Левица                              | 6   |
| Твоја Македонија                  | Пратеничка група на Коалицијата „Твоја Македонија“                | 58  |

The label is the name of the group without its first words (`Пратеничка група на партијата`,
`… на Коалицијата`, `… на коалицијата`) and without the quotation marks; nothing else is changed.

## Parties inside each group (for the reviewer; not in the file)

From the roster and pratenici.mk, which agree:

- **Твоја Македонија** (58): ВМРО-ДПМНЕ 55, Социјалистичка партија на Македонија 2, Демократска
  партија на Србите 1.
- **За европска иднина** (18): Социјалдемократски сојуз на Македонија 15, Нова социјалдемократска
  партија 2, Либерално-демократска партија 1.
- **Европски фронт** (11): Демократска унија за интеграција 9, Движење на Турците на Македонија за
  правда и демократија 1, Движење „Попули“ 1.
- **ВЛЕН** (10): Движење БЕСА 10.
- **Левица** (6): Левица 6.
- **Движење ЗНАМ - За наша Македонија** (5): Движење ЗНАМ 5.
- **Без пратеничка група** (12): Алијанса за Албанците 6, Независни пратеници 3, Демократска унија
  за интеграција 1, Демократска партија на Албанците 1, Алтернатива 1.

## Rows that could not be cross-checked

- **The 12 members in no group.** They are in no group of the 2024 – 2028 structure on sobranie.mk, so
  there is no second source for "no group" other than the six lists not containing them. They
  matched the roster and pratenici.mk by id and name like everyone else. The names are
  Африм Гаши, Бејџан Иљас, Елми Азири, Зиадин Села, Илир Демири, Илире Даути, Мендух Таќи, Миле
  Цеков, Ријад Шаќири, Садик Сулејмани, Садула Дураки, Халил Снопче.
- **The constituency of all 120**, from one source (above).
- Two members have an empty `PoliticalPartyTitle` in the roster (Јованка Тренчевска, Славјанка
  Петровска); pratenici.mk lists both under Социјалдемократски сојуз на Македонија. This does not
  touch the file, which has the group, but it is a gap in the roster.

## Decisions to look at before the first import

- **`party` is the parliamentary group, not the party.** The groups are named after coalitions
  (`Твоја Македонија`, `За европска иднина`, `Европски фронт`, `ВЛЕН`), which a visitor may not map
  to a party at once; the table above says what is in each. Showing the party instead would give 16
  values and a chip row that is not a list a visitor can scan. Changing it later is a change to
  this file and nothing else.
- **`Без пратеничка група`, not `Независни`.** Only 3 of the 12 are listed as independent
  (`Независни пратеници`); the other 9 are members of parties who sit in no group, and calling them
  independent would be a claim the Assembly does not make.

## Refreshing

Replacements happen (the activity page of pratenici.mk notes 4 members who joined after its
reporting period). Compile the file again the same way, compare it with this one, run `pnpm mps:import`: a
member who is not in the new file is set inactive (their positions stay), one who is new is added.
Update this file's date and counts in the same commit.
