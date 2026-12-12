# TiraDados

App/prototipo web para lanzar dados de mesa desde una sola pantalla, con estética **ASCII brutal/terminal**.  
Proyecto personal, offline y ligero (pensado para Android de gama de entrada).

## Estado

- **Fase 1 (actual):** prototipo web estático para iterar funcionalidad y estética en red local.
- **Fase 2 (pendiente, tras visto bueno):** migración a Android (WebView) y compilación de APK.

## Dados soportados

`d2`, `d4`, `d6`, `d8`, `d10`, `d12`, `d20`, `d100`.

## Características del prototipo

- Lanzamiento de dados con resultado aleatorio seguro (`crypto.getRandomValues()` + rejection sampling).
- Animación ASCII 2D breve al tirar.
- La silueta del dado cambia según la cantidad de lados.
- Sin historial, sin cuentas, sin red, sin dependencias externas.
- Archivos estáticos: `index.html`, `styles.css`, `app.js`.

## Estructura

```text
.
├── PLAN_IMPLEMENTACION.md
├── README.md
├── app/src/main/assets/      # Prototipo web (y assets finales para Android)
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── app/src/main/java/...     # Esqueleto Android (Fase 2)
├── scripts/
│   └── serve-local.pl        # Servidor estático local/LAN para Fase 1
└── gradle*, build.gradle...  # Tooling Android
```

## Ejecutar en local / red LAN (Fase 1)

Requiere Perl (ya disponible en el entorno de desarrollo usado).

```bash
cd /home/athirtro/tiradados
perl scripts/serve-local.pl 8080 app/src/main/assets
```

Luego abrir:

- Local: `http://127.0.0.1:8080`
- LAN: `http://<IP-DE-TU-EQUIPO>:8080`

## Compilar Android (Fase 2)

> Requiere el entorno Android/Java configurado (ver `PLAN_IMPLEMENTACION.md`).

```bash
./gradlew assembleDebug
```

APK debug: `app/build/outputs/apk/debug/app-debug.apk`

## Notas

- El prototipo está pensado para pantallas móviles (objetivo: Oppo A6x 5G, 720x1570, 2 GB RAM).
- No usa CDN ni librerías en runtime en la rama principal del prototipo.
- La rama `prototipo-ascii-rest` contiene una prueba usando la librería [ascii.rest](https://ascii.rest/) (MIT) para evaluar integración de animaciones del catálogo.
