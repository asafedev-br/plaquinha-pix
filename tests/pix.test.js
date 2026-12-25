import { readFileSync } from "node:fs";
import jsQR from "jsqr";
import { describe, expect, it } from "vitest";
import { cnpjValido, cpfValido, crc16, lerValor, limpar, montarPix, normalizarChave } from "../src/pix.js";

const chaveAleatoria = "123e4567-e12b-12d1-a456-426655440000";

describe("crc16", () => {
  it("bate com o vetor de referência CCITT-FALSE", () => expect(crc16("123456789")).toBe("29B1"));
});

describe("montarPix", () => {
  it("reproduz o exemplo do manual do BR Code", () => {
    expect(montarPix({ chave: chaveAleatoria, nome: "Fulano de Tal", cidade: "BRASILIA" })).toBe(
      "00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D",
    );
  });
  it("inclui o valor e tira acentos de nome e cidade", () => {
    const p = montarPix({ chave: "+5583900000000", nome: "José Ação", cidade: "João Pessoa", centavos: 2590 });
    expect(p).toContain("540525.90");
    expect(p).toContain("5909Jose Acao");
    expect(p).toContain("6011Joao Pessoa");
    expect(p.slice(-4)).toBe(crc16(p.slice(0, -4)));
  });
});

describe("chaves", () => {
  it.each([
    ["tel", "(83) 90000-0000", "+5583900000000"],
    ["tel", "+55 83 90000-0000", "+5583900000000"],
    ["tel", "55900000000", "+5555900000000"],
    ["doc", "529.982.247-25", "52998224725"],
    ["doc", "11.222.333/0001-81", "11222333000181"],
    ["doc", "12.ABC.345/01DE-35", "12ABC34501DE35"],
    ["email", " Loja@Exemplo.com.br ", "loja@exemplo.com.br"],
    ["rand", chaveAleatoria.toUpperCase(), chaveAleatoria],
  ])("aceita %s %s", (tipo, entrada, saida) => expect(normalizarChave(tipo, entrada)).toBe(saida));

  it.each([
    ["tel", "8332220000"],
    ["tel", "abc83900000000"],
    ["doc", "529.982.247-24"],
    ["doc", "111.111.111-11"],
    ["doc", "11.222.333/0001-80"],
    ["email", "joão@loja.com"],
    ["email", "a@b"],
    ["rand", "123"],
  ])("recusa %s %s", (tipo, entrada) => expect(normalizarChave(tipo, entrada)).toBeNull());

  it("recusa documentos repetidos ou curtos", () => {
    expect(cpfValido("123")).toBe(false);
    expect(cnpjValido("00000000000000")).toBe(false);
  });
});

describe("lerValor", () => {
  it.each([["", 0], ["25,9", 2590], ["25.90", 2590], ["R$ 1.234,56", 123456], ["1.000", 100000], ["7", 700]])(
    "%s vira %i centavos",
    (texto, centavos) => expect(lerValor(texto)).toBe(centavos),
  );
  it.each(["0", "abc", "1,234", "-5", "99999999999"])("recusa %s", (t) => expect(lerValor(t)).toBeNull());
});

describe("limpar", () => {
  it("tira símbolos e espaços repetidos", () => expect(limpar("  Pão & Cia.  ")).toBe("Pao Cia."));
});

describe("QR Code", () => {
  it("o QR gerado é decodificado de volta para o mesmo copia e cola", () => {
    const fonte = readFileSync(new URL("../vendor/qrcode.js", import.meta.url), "utf8");
    const qrcode = new Function(`${fonte}; return qrcode;`)();
    const codigo = montarPix({ chave: chaveAleatoria, nome: "Loja Exemplo", cidade: "Recife", centavos: 100 });
    const q = qrcode(0, "M");
    q.addData(codigo);
    q.make();
    const escala = 4;
    const margem = 4;
    const lado = (q.getModuleCount() + margem * 2) * escala;
    const pixels = new Uint8ClampedArray(lado * lado * 4).fill(255);
    for (let y = 0; y < lado; y++)
      for (let x = 0; x < lado; x++) {
        const r = Math.floor(y / escala) - margem;
        const c = Math.floor(x / escala) - margem;
        const n = q.getModuleCount();
        if (r >= 0 && c >= 0 && r < n && c < n && q.isDark(r, c)) pixels.fill(0, (y * lado + x) * 4, (y * lado + x) * 4 + 3);
      }
    expect(jsQR(pixels, lado, lado).data).toBe(codigo);
  });
});
