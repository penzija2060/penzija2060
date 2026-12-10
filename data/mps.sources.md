# Пратеници: where `data/mps.csv` comes from

The 120 members of the Assembly (Собрание) elected in 2024, for the term 2024 – 2028. Checked on
**2026-11-30**. `pnpm mps:import` writes this file to the `mps` table. The maintainer reviews the
file before it is imported, and again whenever a seat changes hands.

## What the file holds

Five columns, and nothing else about a person (no date of birth, no photo, no phone: the sources
have some of them, and they are not taken). The one field taken beyond the roster is the address.

| Column         | Value                                                                                                                                                                                                       |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`           | The member's `UserId` in the Assembly's open data: the id in the profile address on sobranie.mk (`user-details.nspx?param=<id>`) and the `uuid` on pratenici.mk.                                            |
| `name`         | `FullName` exactly as the Assembly lists it.                                                                                                                                                                |
| `party`        | The **parliamentary group** the member belongs to, as sobranie.mk lists it (below). A member of no group: `Без пратеничка група`.                                                                           |
| `constituency` | `ИЕ 1` … `ИЕ 6`: the electoral unit (изборна единица) of the Assembly's roster.                                                                                                                             |
| `email`        | The member's official address from the same dataset (`Email`), unchanged: always `<name>@sobranie.mk`, three of them with a digit or a hyphen (`V.Adili-Emini`, `B.Stojanoski2`, `D.Jovanoska-Stojanoska`). |

`email` is the only extra field taken: an institutional contact of a public office holder, published
by the Assembly on its portal for the public to use, reproduced unchanged with source and date. The
dataset states no licence (`license_id` null, "Лиценца не е обезбедена", checked 2026-12-10); the
portal's contact is open.data@sobranie.mk; the maintainer decided on 2026-12-10 that no enquiry is
needed: public office holders, public data published by the Assembly itself. Checked on 2026-12-11,
120 of 120 with an address. Refresh: `pnpm mps:fetch`, review the diff, `pnpm mps:import`
(`pnpm mps:fetch` keeps `party` and `constituency` as they are in the file, takes only `Email` by
`UserId`, and writes nothing unless the file has 120 members, every id matches and every address is
a plain `name@sobranie.mk`).

The file is sorted by `party`, then `name`, in Macedonian collation. The page and the CSV
download sort the same way, from the database.

## Sources used

1. **The roster**, from the Assembly's open data portal (CKAN):
   `https://opendata.sobranie.mk/dataset/pratenici-2024-2028`. The portal recreates its 2024 – 2028
   datasets every night at about 00:31 UTC (seen on 2026-11-29 and on 2026-11-30), with a new
   dataset id and resource id each time, so a file address copied from here stops working. The
   current one is in the CKAN record,
   `https://opendata.sobranie.mk/api/3/action/package_show?id=pratenici-2024-2028`
   (`result.resources[0].url`, a JSON file of 33,377 bytes). 120 records, each with `UserId`,
   `FullName`, `PoliticalPartyTitle` (the party the member was elected from), `Constituency`
   (`1` to `6`), `Structure` (`2024 - 2028`). The file was downloaded for the compile late on 2026-11-29 (UTC;
   already 2026-11-30 in Skopje) and again on 2026-11-30 after the nightly refresh: byte for byte the same (SHA-256
   starting `f26db6fa73d14c96`). **The portal states no licence** for it (the dataset page says
   "Лиценца не е обезбедена", and `license_id` in the CKAN record is empty); the data is the
   public roster of public officials, we take four fields from it and name the source, but it is
   not published under an open licence.
2. **The parliamentary groups**, from the Assembly's own site: `https://www.sobranie.mk/pratenichki-grupi.nspx`
   (the list) and `https://www.sobranie.mk/detali-na-pratenicka-grupa.nspx?groupId=<group id>`
   (each group, with its members; the ids are in the table below). The pages are an Angular app
   that reads the site's public JSON service, and the pages themselves are empty without a
   browser, so the data was read from the service the same way the page does:

   ```
   POST https://www.sobranie.mk/Routing/MakePostRequest
   Content-Type: application/json; charset=utf-8
   Cookie: the session cookie that a plain GET of https://www.sobranie.mk/pratenichki-grupi.nspx sets

   {"methodName":"GetAllStructuresForFilter","languageId":1}
       -> the terms; the one with "IsCurrent": true is 5e00dbd6-ca3c-4d97-b748-f792b2fa3473 (2024 - 2028)
   {"methodName":"GetAllParliamentaryGroups","languageId":1,"StructureId":"5e00dbd6-ca3c-4d97-b748-f792b2fa3473"}
       -> the six groups: Id, Name, NumberOfDeputies
   {"methodName":"/GetParliamentaryGroupDetails","parliamentaryGroupId":"<group id>","LanguageId":1}
       -> Members: UserId, FullName, RoleTitle (and counts of the member's activity, not used)
   ```

   (`methodName` of the third call really starts with a slash, as the site's own script sends it;
   `languageId` 1 answers in Macedonian; an answer may start with a byte-order mark.) Read for the compile and again after the
   nightly refresh: the same six groups and the same 108
   members in them.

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

| `party` in the file               | Name on sobranie.mk                                               | MPs | `groupId` on sobranie.mk             |
| --------------------------------- | ----------------------------------------------------------------- | --- | ------------------------------------ |
| Без пратеничка група              | (no group)                                                        | 12  | -                                    |
| ВЛЕН                              | Пратеничка група на коалицијата ВЛЕН                              | 10  | 32cedefb-3a8c-4421-a7e1-d0c9952440b6 |
| Движење ЗНАМ - За наша Македонија | Пратеничка група на партијата „Движење ЗНАМ - За наша Македонија“ | 5   | 6f83cbd1-af39-44e5-bfd0-0cde68932844 |
| Европски фронт                    | Пратеничка група на Коалицијата Европски фронт                    | 11  | d2e3a389-5117-4280-9dbd-809f93838f7c |
| За европска иднина                | Пратеничка група на Коалицијата „За европска иднина“              | 18  | 0772c880-9b99-4709-9b59-af2b07fece55 |
| Левица                            | Пратеничка група на партијата Левица                              | 6   | 8835f86d-df28-4be2-974a-81bbfc9e6fde |
| Твоја Македонија                  | Пратеничка група на Коалицијата „Твоја Македонија“                | 58  | 24639b48-b2aa-4715-9c5d-890db9f87fdf |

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

Replacements happen: the activity page of pratenici.mk (`https://pratenici.mk/mymp`) says "4
стапиле по извештајниот период" (4 joined after its reporting period, January – June 2025), and
its methodology page (`https://pratenici.mk/methodology`) says that members who joined later
(replacements) are in the composition without data for that period, without a number. Compile the
file again the same way (the roster from the CKAN record, the groups from the service above),
compare it with this one, run `pnpm mps:import`: a member who is not in the new file is set
inactive (their positions stay), one who is new is added, and an import that would take more than 10
members off the list is refused unless it is run with `--force`. Update this file's date and counts
in the same commit.
