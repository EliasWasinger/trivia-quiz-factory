// Spanish country names as Latin American viewers know them (Wikidata's label is sometimes the official or an old name).
const NAMES = { China: "China", Taiwan: "Taiwán", Netherlands: "Países Bajos", Eswatini: "Esuatini", "Saudi Arabia": "Arabia Saudita", Myanmar: "Myanmar",
  "DR Congo": "RD del Congo", Congo: "República del Congo", Micronesia: "Micronesia" };
export const countryEs = (i) => NAMES[i.answer.en] || i.answer.es;
export const noVowels = (s) => s.normalize("NFD").replace(/[^A-Za-z ]/g, "").replace(/[aeiou]/gi, "").replace(/ +/g, "   ").trim().toUpperCase();
// Countries whose Spanish name still makes a fair clue: 4 consonants or more, not too long, and no other country leaves the same letters.
export function vowelItems(countries) {
  const all = countries.filter((i) => i.qa.status === "approved").map((i) => ({ ...i, name: countryEs(i), clue: noVowels(countryEs(i)) }));
  return all.filter((i) => i.clue.replace(/ /g, "").length >= 4 && i.clue.length <= 15 && all.filter((o) => o.clue === i.clue).length === 1);
}
