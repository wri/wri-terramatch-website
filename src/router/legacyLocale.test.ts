import { stripLegacyLocale } from "@/router/legacyLocale";

describe("stripLegacyLocale", () => {
  it("strips a locale prefix and returns the locale", () => {
    expect(stripLegacyLocale("/es-MX/auth/login")).toEqual({ pathname: "/auth/login", locale: "es-MX" });
    expect(stripLegacyLocale("/pt-BR/project/abc")).toEqual({ pathname: "/project/abc", locale: "pt-BR" });
  });

  it("matches the prefix case-insensitively, as Next did", () => {
    expect(stripLegacyLocale("/fr-fr/home")).toEqual({ pathname: "/home", locale: "fr-FR" });
  });

  it("maps the bare languages Next accepted to a supported locale", () => {
    expect(stripLegacyLocale("/es/home")).toEqual({ pathname: "/home", locale: "es-MX" });
    expect(stripLegacyLocale("/en/home")).toEqual({ pathname: "/home", locale: "en-US" });
  });

  it("returns the root path for a bare locale", () => {
    expect(stripLegacyLocale("/es-MX")).toEqual({ pathname: "/", locale: "es-MX" });
    expect(stripLegacyLocale("/es-MX/")).toEqual({ pathname: "/", locale: "es-MX" });
  });

  it("leaves other paths alone", () => {
    expect(stripLegacyLocale("/")).toEqual({ pathname: "/" });
    expect(stripLegacyLocale("/entity/sites")).toEqual({ pathname: "/entity/sites" });
    expect(stripLegacyLocale("/english/page")).toEqual({ pathname: "/english/page" });
  });
});
