// Desenho da plaquinha em um canvas de 900 x 1200.

export const ESTILOS = {
  cartaz: { fundo: "#ffd21f", titulo: "#c3141b", tinta: "#161313", valor: "#c3141b", faixa: null, palco: "#a50f17" },
  balcao: { fundo: "#ffffff", titulo: "#ffffff", tinta: "#10231d", valor: "#0b6e52", faixa: "#0b6e52", palco: "#0d3f31" },
  noite: { fundo: "#14161c", titulo: "#ffffff", tinta: "#f3f4f6", valor: "#7df0b8", faixa: null, palco: "#c9ced8" },
};

const MOSTRA = '"Big Shoulders", "Arial Narrow", sans-serif';
const TEXTO = '"Atkinson", system-ui, sans-serif';

function escrever(x, texto, y, tamanho, cor, peso, familia, largura = 800) {
  x.fillStyle = cor;
  x.textAlign = "center";
  let t = tamanho;
  do x.font = `${peso} ${t}px ${familia}`;
  while (x.measureText(texto).width > largura && (t -= 2) > 18);
  x.fillText(texto, 450, y, largura);
}

/** `matriz` é o objeto do qrcode-generator, ou null enquanto faltam dados. */
export function desenharPlaca(x, { estilo, matriz, nome, valor }) {
  const e = ESTILOS[estilo];
  x.fillStyle = e.fundo;
  x.fillRect(0, 0, 900, 1200);
  if (e.faixa) {
    x.fillStyle = e.faixa;
    x.fillRect(0, 0, 900, 300);
  }
  escrever(x, "PAGUE COM PIX", 180, 150, e.titulo, 900, MOSTRA);
  escrever(x, "Aponte a câmera do app do banco", 250, 38, e.faixa ? "#d8f3e8" : e.tinta, 400, TEXTO);

  // O QR fica sempre escuro sobre branco, para qualquer câmera ler.
  x.fillStyle = "#ffffff";
  x.fillRect(120, 305, 660, 660);
  if (matriz) {
    const m = matriz.getModuleCount();
    // 4 módulos de margem branca de cada lado, o mínimo da norma do QR.
    const s = Math.floor(660 / (m + 8));
    const o = 450 - (s * m) / 2;
    const topo = 635 - (s * m) / 2;
    x.fillStyle = "#111111";
    for (let r = 0; r < m; r++)
      for (let c = 0; c < m; c++) if (matriz.isDark(r, c)) x.fillRect(o + c * s, topo + r * s, s, s);
  } else {
    escrever(x, "O QR aparece aqui", 648, 40, "#57606a", 700, TEXTO, 560);
  }

  escrever(x, nome || "Seu nome aqui", 1040, 62, e.tinta, 700, TEXTO);
  escrever(x, valor || "Você escolhe o valor", 1148, valor ? 108 : 52, e.valor, valor ? 900 : 800, MOSTRA);
}
