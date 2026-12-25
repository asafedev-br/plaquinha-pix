// Lógica do Pix (BR Code, padrão EMV), sem DOM. Dinheiro em centavos inteiros.

/** Remove acentos e tudo que o BR Code não aceita com segurança. */
export const limpar = (s) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9 .\-]/g, "").replace(/\s+/g, " ").trim();

const tlv = (id, v) => id + String(v.length).padStart(2, "0") + v;

/** CRC16/CCITT-FALSE em 4 dígitos hexadecimais. */
export function crc16(s) {
  let c = 0xffff;
  for (const ch of s) {
    c ^= ch.charCodeAt(0) << 8;
    for (let i = 0; i < 8; i++) c = (c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1) & 0xffff;
  }
  return c.toString(16).toUpperCase().padStart(4, "0");
}

function digitoMod11(valores, pesos) {
  const resto = valores.reduce((soma, v, i) => soma + v * pesos[i], 0) % 11;
  return resto < 2 ? 0 : 11 - resto;
}

export function cpfValido(cpf) {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  const n = [...cpf].map(Number);
  return [9, 10].every((t) => digitoMod11(n.slice(0, t), n.slice(0, t).map((_, i) => t + 1 - i)) === n[t]);
}

/** Aceita o CNPJ numérico e o alfanumérico (valor do caractere = ASCII - 48). */
export function cnpjValido(cnpj) {
  if (!/^[A-Z0-9]{12}\d{2}$/.test(cnpj) || /^(.)\1{13}$/.test(cnpj)) return false;
  const n = [...cnpj].map((c) => c.charCodeAt(0) - 48);
  const pesos = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  return digitoMod11(n.slice(0, 12), pesos.slice(1)) === n[12] && digitoMod11(n.slice(0, 13), pesos) === n[13];
}

/** Devolve a chave no formato que o Pix espera, ou null se for inválida. */
export function normalizarChave(tipo, texto) {
  const v = texto.trim();
  if (tipo === "tel") {
    if (!/^\+?[\d\s().\-]+$/.test(v)) return null;
    const d = v.replace(/\D/g, "");
    const n = d.length === 13 && d.startsWith("55") ? d.slice(2) : d;
    return /^[1-9]{2}9\d{8}$/.test(n) ? "+55" + n : null;
  }
  if (tipo === "doc") {
    const d = v.replace(/[.\-/\s]/g, "").toUpperCase();
    return cpfValido(d) || cnpjValido(d) ? d : null;
  }
  if (tipo === "email") {
    return v.length <= 77 && /^[\x21-\x7e]+$/.test(v) && /^[^@]+@[^@]+\.[^@.]+$/.test(v) ? v.toLowerCase() : null;
  }
  return /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(v) ? v.toLowerCase() : null;
}

/** "1.234,50", "25,9" ou "25.90" em centavos. Vazio vale 0 (valor livre); inválido vale null. */
export function lerValor(texto) {
  const v = texto.replace(/\s|R\$/g, "");
  if (!v) return 0;
  const m = v.match(/^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/) ?? v.match(/^(\d+)\.(\d{1,2})$/);
  if (!m) return null;
  const centavos = Number(m[1].replace(/\./g, "")) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  return centavos > 0 && centavos < 1e12 ? centavos : null;
}

/** Monta o Pix copia e cola. `chave` já normalizada; nome até 25 e cidade até 15 caracteres. */
export function montarPix({ chave, nome, cidade, centavos = 0 }) {
  const corpo =
    tlv("00", "01") +
    tlv("26", tlv("00", "br.gov.bcb.pix") + tlv("01", chave)) +
    tlv("52", "0000") +
    tlv("53", "986") +
    (centavos ? tlv("54", (centavos / 100).toFixed(2)) : "") +
    tlv("58", "BR") +
    tlv("59", limpar(nome).slice(0, 25).trim()) +
    tlv("60", limpar(cidade).slice(0, 15).trim()) +
    tlv("62", tlv("05", "***")) +
    "6304";
  return corpo + crc16(corpo);
}
