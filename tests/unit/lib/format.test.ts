import { describe, expect, it } from "vitest";
import {
  ageFrom,
  formatCOP,
  formatDate,
  formatMatchKickoff,
  getCountdown,
  toBogotaParts,
} from "@/lib/format";

describe("formatCOP", () => {
  it("convierte centavos a pesos sin decimales", () => {
    expect(formatCOP(12_000_000)).toBe("$ 120.000");
  });
  it("redondea al peso más cercano", () => {
    expect(formatCOP(150)).toBe("$ 2");
    expect(formatCOP(149)).toBe("$ 1");
  });
  it("acepta bigint", () => {
    expect(formatCOP(BigInt(250_000_00))).toBe("$ 250.000");
  });
});

describe("zona horaria America/Bogota", () => {
  // 20:00 en Bogotá (UTC-5) = 01:00 UTC del día siguiente
  const kickoff = "2027-02-15T01:00:00Z";

  it("toBogotaParts devuelve el día local, no el UTC", () => {
    expect(toBogotaParts(kickoff)).toEqual({ year: 2027, month: 2, day: 14, hour: 20, minute: 0 });
  });
  it("formatDate usa el día de Bogotá", () => {
    expect(formatDate(kickoff)).toBe("14 de febrero de 2027");
  });
  it("formatMatchKickoff muestra día corto y hora en 12 h", () => {
    const text = formatMatchKickoff(kickoff);
    expect(text).toMatch(/^Dom 14 feb · 8:00/);
    expect(text).toMatch(/p\.\s?m\.$/);
  });
});

describe("getCountdown", () => {
  it("calcula días, horas, minutos y segundos", () => {
    const now = Date.parse("2027-02-10T00:00:00Z");
    expect(getCountdown("2027-02-11T01:02:03Z", now)).toEqual({
      days: 1,
      hours: 1,
      minutes: 2,
      seconds: 3,
      done: false,
    });
  });
  it("marca done cuando ya pasó", () => {
    expect(getCountdown("2027-01-01T00:00:00Z", Date.parse("2027-01-02T00:00:00Z")).done).toBe(true);
  });
});

describe("ageFrom", () => {
  it("no suma el año antes del cumpleaños", () => {
    expect(ageFrom("1996-02-22", new Date("2027-02-21T12:00:00Z"))).toBe(30);
    expect(ageFrom("1996-02-22", new Date("2027-02-22T12:00:00Z"))).toBe(31);
  });
});
