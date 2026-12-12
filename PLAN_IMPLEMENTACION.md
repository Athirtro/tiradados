# Plan de implementación — TiraDados

**Estado:** Actualizado (con ajustes acordados). Fase 1 en ejecución.  
**Ubicación del proyecto:** `/home/athirtro/tiradados`

## 0. Enfoque en dos fases (acordado)

### Fase 1 — Prototipado web (actual)
- Construir el sitio web tal cual se planeó, usando archivos estáticos (`index.html`, `styles.css`, `app.js`).
- Exponerlo en la red local mediante un servidor web ligero para iterar funcionalidad y estética.
- Los archivos fuente del prototipo vivirán en `app/src/main/assets/` (misma ruta que usará Android), para que no haya "port" posterior: la migración sea copiar/usar lo ya validado.
- **Criterio de salida de Fase 1:** el usuario da visto bueno a funcionalidad y estética en el navegador (PC/móvil en red local).

### Fase 2 — Migración a Android (solo tras visto bueno)
- Verificar que el sitio sea 100% estático/local (sin CDN, sin build runtime).
- Ajustar `MainActivity`/WebView si hace falta para cargar los assets locales y pulir detalles Android.
- Compilar APK debug (`./gradlew assembleDebug`) y probar en el Oppo A6x 5G.
- **Criterio de salida de Fase 2:** APK instalable, comportamiento correcto en teléfono.

> Nota: No se usa npm ni bundler. La "tecnología ASCII" se implementa en JS propio (vanilla) dentro de los assets estáticos. Esto evita dependencias y mantiene el runtime offline.

## 1. Resumen del producto

TiraDados es una app personal para lanzar dados de mesa desde una sola pantalla, con identidad visual **ASCII brutal/terminal**. La interacción principal es una **animación de tirada 2D en ASCII** donde el dado cambia de forma según la cantidad de lados.

**Qué hará:**
- Botones para: d2, d4, d6, d8, d10, d12, d20, d100.
- Al pulsar un dado: animación ASCII breve de "tirada" y resultado final.
- El resultado se muestra grande, dentro/con la silueta ASCII correspondiente al dado elegido.
- Mostrar el tipo de dado lanzado (ej. `d20`).
- Funcionar offline (sin recursos remotos).

**Qué no hará:**
- **Sin historial** (confirmado).
- Sin cuentas, login, sync, anuncios, analíticas, sonido.
- Sin red/permisos de internet.
- Sin tiradas complejas (`3d6+2`), modificadores, macros.
- Sin backend/Python.
- Sin dependencias externas (npm/runtime/CDN).

## 2. Dispositivo objetivo (para Fase 2)

Oppo A6x 5G (objetivo de usuario: **2 GB RAM**). Referencia técnica consultada:
- Pantalla: 6.75" IPS LCD, **720x1570 (HD+)**, 19.5:9, ~256 ppi, 120 Hz.
- SoC: MediaTek Dimensity 6300. GPU: **Mali-G57 MC2** (entrada).
- Android 15 / ColorOS 15; WebView moderno.

Implicaciones:
- Diseñar para 720x1570 / ~360dp de ancho lógico.
- DOM mínimo, sin imágenes/fuentes remotas, sin canvas/WebGL, sin blur/sombras pesadas.
- Animación limitada a **8-12 fps**, solo durante la tirada; 0 fps en reposo.
- Un solo timer/loop activo a la vez.

## 3. Decisiones técnicas

### 3.1. Arquitectura de la UI
- Archivos estáticos locales: `app/src/main/assets/index.html`, `styles.css`, `app.js`.
- Mismo código sirve para prototipo web y para WebView Android.
- Tipografía: `monospace` del sistema (sin fuentes externas).
- Render de animación: elemento `<pre>`/bloque texto con `textContent` (no `innerHTML`).

### 3.2. Animación ASCII (núcleo visual)
- **2D ASCII, sin 3D.**
- Cada dado tiene una **silueta ASCII** según sus lados (forma cambia por dado):
  - d2: moneda/ficha circular estilizada.
  - d4: triángulo.
  - d6: cuadrado.
  - d8: rombo.
  - d10: rombo alargado / forma d10 estilizada.
  - d12: hexágono.
  - d20: hexágono facetado/diamante (icono d20 2D).
  - d100: forma percentil (`%`/doble rombo estilizado).
- Animación de tirada: durante ~500-700 ms se muestran frames de "ruido/scramble" dentro de la silueta del dado seleccionado (10 fps aprox.), luego se revela el número final centrado.
- Mientras anima, se ignoran taps repetidos para evitar solapamiento.
- Implementación propia en JS vanilla (sin librería externa). ascii.rest se evaluó como referencia (MIT), pero no se usa en runtime por ser innecesario para este caso y para mantener cero dependencias.

### 3.3. Aleatoriedad
- `crypto.getRandomValues()` + **rejection sampling** (sin sesgo de módulo).
- Fallback a `Math.random()` solo si Web Crypto no está disponible (improbable).
- Rangos por defecto (consistentes):
  - d2 1-2, d4 1-4, d6 1-6, d8 1-8, d10 **1-10**, d12 1-12, d20 1-20, d100 **1-100**.

### 3.4. Sin historial / sin persistencia
- Confirmado: no historial, no `localStorage`, no archivos.

### 3.5. Android (Fase 2)
- Java, `android.app.Activity`, tema de framework, sin AndroidX extra.
- 0 dependencias Gradle.
- WebView seguro: JS habilitado; acceso archivo/contenido externo deshabilitado; sin `addJavascriptInterface`; sin geolocalización.
- Carga: `file:///android_asset/index.html`.

### 3.6. Servidor local (Fase 1)
- Servidor estático ligero para pruebas en red local.
- Script previsto: `scripts/serve-local.pl` (Perl, sin dependencias externas; Perl ya está disponible en el entorno) o comando equivalente.
- Debe servir `app/src/main/assets/` en `0.0.0.0:<puerto>` para acceso desde el teléfono/otros equipos en la LAN.

## 4. Estructura de archivos

```
/home/athirtro/tiradados
├── PLAN_IMPLEMENTACION.md
├── .gitignore
├── build.gradle / settings.gradle / gradle.properties / gradlew / gradle/
├── local.properties (no versionado)
├── scripts/
│   └── serve-local.pl              # servidor estático ligero para Fase 1
└── app/
    ├── build.gradle
    ├── proguard-rules.pro
    └── src/main/
        ├── AndroidManifest.xml
        ├── java/com/personal/tiradados/MainActivity.java
        ├── res/values/strings.xml
        └── assets/
            ├── index.html          # UI
            ├── styles.css          # estilo ASCII brutal
            └── app.js              # RNG + animación + lógica de dados
```

## 5. Tareas

### Fase 1 — Prototipado web
- [ ] **P1.1 Actualizar plan** (este documento).
- [ ] **P1.2 Implementar UI estática** (`index.html`, `styles.css`) con estilo brutal/terminal y layout responsive.
  - Aceptación: se ven 8 botones, área de resultado ASCII, etiqueta de dado; sin historial; sin scroll horizontal en móvil.
- [ ] **P1.3 Implementar lógica de dados + animación ASCII** (`app.js`).
  - Aceptación: cada dado entrega rango correcto; animación de tirada 2D visible; forma cambia según dado; resultado final correcto; sin timers colgados; taps bloqueados durante animación.
- [ ] **P1.4 Servidor local en red LAN** (`scripts/serve-local.pl`).
  - Aceptación: servidor sirve `app/src/main/assets` en `0.0.0.0` y es accesible desde otro dispositivo en la red.
- [ ] **P1.5 Iteración visual/funcional con usuario**.
  - Aceptación: usuario da visto bueno.

### Fase 2 — Migración Android (tras visto bueno)
- [ ] **P2.1 Ajustar `MainActivity` WebView** para cargar assets locales con configuración segura.
  - Aceptación: app abre y muestra la UI local.
- [ ] **P2.2 Verificación offline/estática** (sin URLs remotas).
  - Aceptación: grep de `http(s)` en assets sin resultados.
- [ ] **P2.3 Build APK debug**.
  - Aceptación: `./gradlew assembleDebug` BUILD SUCCESSFUL; `aapt2`/`apksigner` OK.
- [ ] **P2.4 Prueba en Oppo A6x 5G**.
  - Aceptación: usuario valida en dispositivo.

## 6. Pruebas

### Fase 1 (web)
- 20 tiradas manuales por dado (rango correcto).
- Prueba de cordura 10.000 tiradas por dado (snippet en consola): todos los valores aparecen, distribución razonable.
- Revisión rejection sampling.
- Verificar que la forma ASCII cambia por dado.
- Verificar que la animación termina y no se superpone.
- Verificar en viewport móvil (720x1570 / 360dp) y en PC.
- Verificar sin errores en consola.

### Fase 2 (Android)
- `./gradlew clean assembleDebug` OK.
- `aapt2 dump badging` / `apksigner verify` OK.
- Instalación y prueba real en Oppo A6x 5G.

## 7. Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Animación consume CPU/RAM | Texto puro, 10 fps, <700 ms, 1 timer, `textContent`, DOM fijo. |
| Formas ASCII no "perfectas" para d10/d12/d20 | Usar siluetas 2D reconocibles + etiqueta `dN` visible; iterar en Fase 1 con feedback. |
| WebView viejo/inconsistente | Mantener JS vanilla simple, sin APIs raras; fallback RNG. |
| Sudo no disponible para instalar servidor | Usar Perl (ya instalado) para servidor estático local. |
| npm no disponible | No se usa; implementación propia. |

## 8. Decisiones abiertas (confirmar durante Fase 1)

1. d10: **1-10** (default) o 0-9.
2. d100: **1-100** (default) o 00-90.
3. Estética: brutal terminal verde/alto contraste (default propuesto) o blanco/sobrio.
4. Nivel de "ruido" de la animación (más caótico o más limpio).
5. Idioma: español (default).
6. Nombre: "TiraDados" (default).

---
**Fase 1 en curso. Fase 2 bloqueada hasta visto bueno del usuario.**
