# Museum of Human Discovery: exhibit review record

Phase 1 opens the Physics wing with ten scientists from the Planet America research roster
(`data/catalogue.json`, imported by `tools/import-roster.mjs`). An exhibit is shown in full only
after every check below passes. The other roster entries stay `candidate` until they are reviewed. Candidate names are not shown on the site or kept in this public repository; the public file holds only reviewed exhibits and a count of candidates per wing.

## Checks for each exhibit
1. **Identity:** the roster row matches one person (name, death year and field), cross-checked with the source below.
2. **Deceased and American:** death date and place, and US birth or US career/citizenship, from the source.
3. **Facts:** every date and claim on the exhibit appears in a listed source. No quotations are used.
4. **School of Thought:** labelled `historical` only where historians document a school or approach;
   otherwise "Digital Valley research theme inspired by …" (Charter, Article 3).
5. **Images:** portraits come only from Wikimedia Commons through the roster's Wikidata record, after the
   browser checks that the record's birth and death years match; author and licence are shown. The
   full-length figure in each chamber is a stylised hologram of the AI fellow, not a likeness of the scientist.
6. **Ethics and context:** wartime weapons work, honours disputes and other documented context are stated plainly.
7. **Fellow:** labelled as an educational AI interpretation; its notes come only from the checked facts.

## Phase 1 exhibits (reviewed 30 December 2026)
| Exhibit | Roster row | Main source checked | Context noted |
|---|---|---|---|
| Joseph Henry | 750 (Wikidata Q157043) | Smithsonian Institution Archives biography | Faraday published induction first |
| J. Willard Gibbs | 761 (Q153243) | MacTutor, University of St Andrews | – |
| Albert A. Michelson | 1 | Nobel Prize facts page | – |
| Arthur H. Compton | 5 | Nobel Prize facts page | Led the Metallurgical Laboratory (Manhattan Project) |
| Ernest O. Lawrence | 22 | Nobel Prize facts page; US DOE biography | Uranium isotope separation (Manhattan Project) |
| Hans Bethe | Nobel tier | Nobel Prize facts and biography pages | Led the Los Alamos theoretical division; later arms-control work |
| Maria Goeppert Mayer | 66 | Nobel Prize biography | Isotope separation work at Columbia |
| John Bardeen | Nobel tier | Nobel Prize facts page | – |
| Chien-Shiung Wu | 151 (Q450317) | US National Park Service biography; NIST history | Not included in the 1957 Nobel Prize; Manhattan Project work |
| Richard P. Feynman | 84 | Nobel Prize facts and biography pages | Los Alamos; conduct described in his own memoirs |

## Not yet done
- A rights check of each portrait by a person (the page shows only free-licensed Commons files and credits them).
- Review of the other 989 roster entries.
- The roster file ends at row 999; row 1000 was not in the export.
