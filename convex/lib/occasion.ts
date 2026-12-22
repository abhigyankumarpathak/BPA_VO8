// How an occasion reads in a sentence: "Maya's birthday", "Alex's Christmas",
// "Sam's big day". Holidays keep their capital letter; "Other" or no
// occasion becomes "big day". Used by the server and the shared page.
const PROPER_NOUNS = new Set(["Christmas", "Hanukkah"]);

export function occasionPhrase(occasion: string | null | undefined): string {
  if (!occasion || occasion === "Other") return "big day";
  return PROPER_NOUNS.has(occasion) ? occasion : occasion.toLowerCase();
}
