# Plaquinha Pix

Digite a chave, o nome e a cidade e saia com a plaquinha do balcão: QR Code, Pix copia e cola e, se quiser, o valor. Feita para pequenos negócios. Sem cadastro e sem servidor.

**Usar agora:** https://asafedev-br.github.io/plaquinha-pix/

![Tela da Plaquinha Pix com a prévia no estilo Cartaz](docs/tela.png)

## O que faz

- Gera o BR Code (Pix estático) para celular, CPF, CNPJ (inclusive o alfanumérico), e-mail ou chave aleatória.
- Confere os dígitos verificadores de CPF e CNPJ antes de gerar.
- Três estilos de placa: Cartaz, Balcão e Noite.
- Imprime uma placa grande ou quatro pequenas por folha A4, para as mesas.
- Baixa em PNG e copia o código.
- Lembra os dados neste aparelho, com botão para apagar.

## Rodar no computador

O app usa módulos ES, então precisa de um servidor local (abrir o `index.html` direto não funciona).

```bash
npm start              # serve a pasta
npm install
npm run test:coverage  # testes
```

## Estrutura

| Pasta | Conteúdo |
|---|---|
| `src/pix.js` | Lógica do Pix, sem DOM, coberta por testes |
| `src/placa.js` | Desenho da placa em Canvas |
| `src/main.js` | Formulário, impressão e download |
| `vendor/` | [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), de Kazuhiko Arase (MIT) |
| `fonts/` | Big Shoulders Display e Atkinson Hyperlegible (SIL OFL) |

## Decisões

| Escolha | Motivo |
|---|---|
| Valor em centavos inteiros | Evita erro de arredondamento |
| Fontes e biblioteca no repositório | A página não chama nenhum serviço externo |
| QR sempre escuro sobre branco, com margem de 4 módulos | Legibilidade em qualquer estilo |
| Estilo Cartaz como padrão | Lembra o cartaz de preço do comércio de bairro e chama atenção no balcão |

## Limites

- É Pix estático: a página não sabe se o pagamento foi feito. Confira no app do banco.
- A página não consulta o Banco Central, então não sabe se a chave existe. Leia o QR no seu banco e confira o recebedor antes de imprimir.
- Ainda não foi testado com app de banco real, nem em Firefox, Safari ou celular físico.

Para validar CPF, CNPJ e Pix em TypeScript, veja o [brazil-kit](https://github.com/asafedev-br/brazil-kit).

## Licença

MIT
