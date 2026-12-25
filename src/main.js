import { lerValor, limpar, montarPix, normalizarChave } from "./pix.js";
import { desenharPlaca, ESTILOS } from "./placa.js";

const $ = (id) => document.getElementById(id);
const form = $("form");
const canvas = $("placa");
const ctx = canvas.getContext("2d");
const CAMPOS = ["tipo", "chave", "nome", "cidade", "valor"];
const GUARDA = "plaquinha-pix";
const DICAS = {
  tel: ["(83) 90000-0000", "Celular com DDD."],
  doc: ["000.000.000-00", "CPF ou CNPJ, com ou sem pontuação."],
  email: ["contato@loja.com.br", "O e-mail cadastrado como chave."],
  rand: ["00000000-0000-0000-0000-000000000000", "Cole a chave que o banco gerou."],
};
const tocados = new Set();
let codigo = "";

const escolhido = (nome) => form.elements[nome].value;

function guardar() {
  const dados = Object.fromEntries([...CAMPOS, "estilo", "folha"].map((c) => [c, escolhido(c)]));
  try { localStorage.setItem(GUARDA, JSON.stringify(dados)); } catch { /* navegação privada */ }
}

function restaurar() {
  try {
    const dados = JSON.parse(localStorage.getItem(GUARDA)) ?? {};
    for (const [campo, v] of Object.entries(dados)) if (form.elements[campo]) form.elements[campo].value = v;
  } catch { /* sem dados guardados */ }
}

function marcar(campo, mensagem) {
  const visivel = mensagem && tocados.has(campo) ? mensagem : "";
  $(`erro-${campo}`).textContent = visivel;
  $(campo).setAttribute("aria-invalid", String(Boolean(visivel)));
}

function atualizar() {
  const tipo = escolhido("tipo");
  const chave = normalizarChave(tipo, $("chave").value);
  const nome = $("nome").value.trim();
  const cidade = $("cidade").value.trim();
  const centavos = lerValor($("valor").value);
  [$("chave").placeholder, $("dica-chave").textContent] = DICAS[tipo];

  marcar("chave", $("chave").value && !chave ? "Chave inválida para esse tipo. Confira os números." : "");
  marcar("nome", nome && !limpar(nome) ? "Use letras ou números." : "");
  marcar("cidade", cidade && !limpar(cidade) ? "Use letras ou números." : "");
  marcar("valor", centavos === null ? "Valor inválido. Exemplo: 25,90" : "");

  const faltam = [!chave && "chave", !limpar(nome) && "nome", !limpar(cidade) && "cidade", centavos === null && "valor correto"].filter(Boolean);
  codigo = faltam.length ? "" : montarPix({ chave, nome, cidade, centavos });
  $("codigo").value = codigo;
  $("status").textContent = codigo ? "Plaquinha pronta." : `Falta: ${faltam.join(", ")}.`;
  for (const id of ["copiar", "baixar", "imprimir"]) $(id).disabled = !codigo;

  let matriz = null;
  if (codigo) {
    matriz = window.qrcode(0, "M");
    matriz.addData(codigo);
    matriz.make();
  }
  const estilo = escolhido("estilo");
  document.documentElement.style.setProperty("--palco", ESTILOS[estilo].palco);
  const valor = centavos ? (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "";
  desenharPlaca(ctx, { estilo, matriz, nome, valor });
}

form.addEventListener("submit", (ev) => ev.preventDefault());
form.addEventListener("input", (ev) => {
  if (ev.target.name === "tipo") {
    $("chave").value = "";
    tocados.delete("chave");
  }
  atualizar();
  guardar();
});
form.addEventListener("focusout", (ev) => {
  if (ev.target.value) tocados.add(ev.target.id);
  atualizar();
});

$("copiar").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(codigo);
    $("status").textContent = "Código copiado.";
  } catch {
    $("codigo").select();
    $("status").textContent = "Não deu para copiar sozinho. O código está selecionado: use Ctrl+C.";
  }
});

$("baixar").addEventListener("click", () => {
  const a = document.createElement("a");
  a.download = "plaquinha-pix.png";
  a.href = canvas.toDataURL("image/png");
  a.click();
});

$("imprimir").addEventListener("click", async () => {
  const quantas = Number(escolhido("folha"));
  const src = canvas.toDataURL("image/png");
  const imagens = Array.from({ length: quantas }, () => Object.assign(new Image(), { src, alt: "" }));
  $("impressao").dataset.folha = quantas;
  $("impressao").replaceChildren(...imagens);
  await Promise.all(imagens.map((i) => i.decode()));
  window.print();
});

$("limpar").addEventListener("click", () => {
  form.reset();
  tocados.clear();
  try { localStorage.removeItem(GUARDA); } catch { /* nada a apagar */ }
  atualizar();
});

restaurar();
atualizar();
document.fonts.load('900 100px "Big Shoulders"').then(() => Promise.all([
  document.fonts.load('800 50px "Big Shoulders"'),
  document.fonts.load('400 40px "Atkinson"'),
  document.fonts.load('700 60px "Atkinson"'),
])).finally(atualizar);
