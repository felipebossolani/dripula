# Dripula

[English](README.md) · [Português](README.pt-BR.md) · **Español**

![Un laberinto de castillo pintado con un rastro de sangre, junto al logotipo de Dripula](web/og.png)

Eres un vampiro hambriento, atrapado en un castillo. Comes gotas de sangre, pero también sangras, y
los fantasmas siguen el olor.

Dripula es un juego de laberintos para el navegador. Toda la lógica está escrita en
[Blood](https://github.com/anomalyco/blood) y compilada a WebAssembly; la página que la rodea es
JavaScript puro.

**Juega:** <https://felipebossolani.github.io/dripula/>

<a href="docs/media/trailer.es.mp4"><img src="docs/media/trailer.es.webp" width="360" alt="Una vuelta por el castillo: el rastro de sangre, el Rastreador tras el olor, una luna de sangre y el laberinto pintado"></a>

[Mira el tráiler con sonido](docs/media/trailer.es.mp4)

## Cómo se juega

- **El rastro:** cada paso deja olor. Volver a pasar por el mismo sitio lo refuerza, y el hambre te
  hace sangrar más.
- **Los fantasmas:** el Rastreador sigue el olor más fuerte y se lo va comiendo. El Emboscador te
  corta el paso, el Guardián protege el mayor grupo de gotas y el Cobarde solo persigue de lejos.
- **El truco:** come para pasar desapercibido, o recorre dos veces un tramo para crear un cebo y
  escapar por el otro lado.
- **Castillo del Día:** el mismo castillo nuevo para todos cada día, sin última noche. Con `?seed=`
  en la dirección abres cualquier castillo.
- **Campaña:** 20 noches en cinco alas.

## Qué necesitas

- Blood **0.0.28** (versión fijada en `package.blood`)
- clang 16 o posterior y `wasm-ld`
- Node 22 o posterior, para el servidor local y las pruebas
- Google Chrome, para las pruebas de diseño

Para instalar el compilador en la versión correcta:

```sh
curl -fsSL https://blood-lang.org/install.sh -o install.sh
sh install.sh --version 0.0.28
export PATH="$HOME/.blood/bin:$PATH"
```

## Ejecutar

```sh
sh tools/build.sh        # genera web/game.wasm y muestra su tamaño
node tools/serve.mjs     # http://localhost:8123
```

## Probar

```sh
sh tools/test.sh             # compila y ejecuta todas las pruebas
node tools/fairness.mjs      # un bot juega la noche 1 de 1.000 castillos y toda la campaña
node tools/playtest.mjs      # un bot juega en Chrome; las capturas quedan en tests/out/
```

Las reglas están en [docs/rules.md](docs/rules.md) (en inglés).

## Créditos

Creado por Felipe Bossolani:
[X](https://x.com/felipebossolani) ·
[GitHub](https://github.com/felipebossolani)

Inspirado en los juegos de laberintos de los 80. Sin relación con Bandai Namco.

## Licencia

[MIT](LICENSE). Las licencias de terceros están en [third_party](third_party/README.md).
