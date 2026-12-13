// Country names from the browser/runtime's own region names (Intl.DisplayNames),
// the same approach lib/leaderboard/countries.ts uses, so there is no name
// table to maintain.

let displayNames: Intl.DisplayNames | null | undefined;

export function countryName(code: string): string {
  if (displayNames === undefined) {
    try {
      displayNames = new Intl.DisplayNames(["en"], { type: "region" });
    } catch {
      displayNames = null;
    }
  }
  try {
    const name = displayNames?.of(code);
    return name && name !== code ? name : code;
  } catch {
    return code;
  }
}
