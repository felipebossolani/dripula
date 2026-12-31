# Dripula

[English](README.md) · **Português** · [Español](README.es.md)

![Um labirinto de castelo pintado com um rastro de sangue, ao lado do logotipo de Dripula](web/og.png)

Você é um vampiro faminto, preso em um castelo. Você come gotas de sangue, mas também sangra, e os
fantasmas seguem o cheiro.

Dripula é um jogo de labirinto para navegador. Toda a lógica é escrita em
[Blood](https://github.com/anomalyco/blood) e compilada para WebAssembly; a página em volta é
JavaScript puro.

**Jogue:** <https://felipebossolani.github.io/dripula/>

<a href="docs/media/trailer.pt-BR.mp4"><img src="docs/media/trailer.pt-BR.webp" width="360" alt="Uma volta pelo castelo: o rastro de sangue, o Farejador atrás do cheiro, uma lua de sangue e o labirinto todo pintado"></a>

[Veja o trailer com som](docs/media/trailer.pt-BR.mp4)

## Como se joga

- **O rastro:** cada passo deixa cheiro. Passar de novo pelo mesmo lugar reforça, e a fome faz você
  sangrar mais.
- **Os fantasmas:** o Farejador segue o cheiro mais forte e vai comendo o rastro. O Emboscador corta
  o seu caminho, o Guardião protege o maior grupo de gotas e o Covarde só persegue de longe.
- **O truque:** coma para passar despercebido, ou ande duas vezes no mesmo trecho para criar uma
  isca e fugir pelo outro lado.
- **Castelo do Dia:** o mesmo castelo novo para todo mundo a cada dia, sem última noite. Com
  `?seed=` no endereço você abre qualquer castelo.
- **Campanha:** 20 noites em cinco alas.

## O que você precisa

- Blood **0.0.28** (versão fixada em `package.blood`)
- clang 16 ou mais novo e `wasm-ld`
- Node 22 ou mais novo, para o servidor local e os testes
- Google Chrome, para os testes de layout

Para instalar o compilador na versão certa:

```sh
curl -fsSL https://blood-lang.org/install.sh -o install.sh
sh install.sh --version 0.0.28
export PATH="$HOME/.blood/bin:$PATH"
```

## Rodar

```sh
sh tools/build.sh        # gera web/game.wasm e mostra o tamanho
node tools/serve.mjs     # http://localhost:8123
```

## Testar

```sh
sh tools/test.sh             # compila e roda todos os testes
node tools/fairness.mjs      # um bot joga a noite 1 de 1.000 castelos e a campanha inteira
node tools/playtest.mjs      # um bot joga no Chrome; as capturas ficam em tests/out/
```

As regras estão em [docs/rules.md](docs/rules.md) (em inglês).

## Créditos

Criado por Felipe Bossolani:
[X](https://x.com/felipebossolani) ·
[GitHub](https://github.com/felipebossolani)

Inspirado nos jogos de labirinto dos anos 80. Sem vínculo com a Bandai Namco.

## Licença

[MIT](LICENSE). As licenças de terceiros ficam em [third_party](third_party/README.md).
