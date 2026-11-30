// Hand-made corrections for creator strings that cannot be split or merged by rule (GRIND 4, Fable point 1).
// Every entry is logged in docs/BESLUT.md. Only the strings below are touched; everything else goes through the rules in makers.mjs.

/**
 * Parts (as split after a closing parenthesis) that hold several creators, or a creator with a typo.
 * Key: the part exactly as it appears in `upphov`, trimmed. Value: the creators it really contains.
 */
export const PART_OVERRIDES = {
  'Hellberg, H., Påhlman, A.E': ['Hellberg, Henning (1861-1934)', 'Påhlman, August Emanuel (1880-1947)'],
  'Nils Hanzon, Påhlman, A.E': ['Hanzon, Nils (1884-1966)', 'Påhlman, August Emanuel (1880-1947)'],
  'Nils Hanzon, Hellberg, Henning (1861-1934)': ['Hanzon, Nils (1884-1966)', 'Hellberg, Henning (1861-1934)'],
  'Topografiska corpsen, Alfred Bentzer (1856-1915)': ['Topografiska corpsen', 'Alfred Bentzer (1856-1915)'],
  // The raw string 'Burg (Junior), Hieron von der' is split after the parenthesis, so it arrives in two parts.
  'Burg (Junior)': [],
  'Hieron von der': ['Hieron von der Burg (Junior)'],
  'Mentzer, Thure von (1807-1892': ['Mentzer, Thure von (1807-1892)'],
  'Bengtsson, Lars, Stockholms stadsmuseum': ['Bengtsson, Lars', 'Stockholms stadsmuseum'],
  'Brodin, Rudolf, Dahlman, C. E.': ['Brodin, Rudolf', 'Dahlman, C. E.'],
  'Jansson, Konrad, Essen, Thure': ['Jansson, Konrad', 'Essen, Thure'],
  'Hedlund, G, Gillberg, Axel (1859-1928)': ['Hedlund, G', 'Gillberg, Axel (1859-1928)'],
  'Generallantmäterikontoret, Lundgren, Carl Gustaf (1779-1854)': [
    'Generallantmäterikontoret',
    'Lundgren, Carl Gustaf (1779-1854)',
  ],
  'Stockholms fastighetsregisterkontor, Långström, Carl Rickard (1899-1984)': [
    'Stockholms fastighetsregisterkontor',
    'Långström, Carl Rickard (1899-1984)',
  ],
  'W. B. Clark, B. R. Davies': ['W. B. Clark', 'B. R. Davies'],
  'Ture Torbjörnsson, t.f. Förste lantmätare': ['Ture Torbjörnsson'],
};

/**
 * Same person under a different spelling. Only where the posts themselves point to the same person
 * (same map series, same co-creators); an inference, so each one is logged in docs/BESLUT.md.
 * Key and value: a single creator string.
 */
export const ALIASES = {
  'Påhlman, A.E': 'Påhlman, August Emanuel (1880-1947)',
  'Nils Hanzon': 'Hanzon, Nils (1884-1966)',
  'Hellberg, H.': 'Hellberg, Henning (1861-1934)',
};
