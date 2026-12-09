# NEXO — Simulador de evacuación de edificios

Aplicación web para diseñar el plano de un edificio y simular cómo evacúan las personas por sus salidas. Permite comparar algoritmos de búsqueda de rutas (A\*, Dijkstra y BFS) y medir tiempos, distancias, congestión y uso de cada salida.

> **Demo:** [https://nicobouli.github.io/nexo-simulador-evacuacion/](https://nicobouli.github.io/nexo-simulador-evacuacion/)

![Captura de NEXO](docs/captura.png)

## Características

- **Editor de planos** sobre una cuadrícula (por defecto 40×25, configurable de 10 a 80 columnas y de 10 a 50 filas) con paredes, habitaciones, puertas, salidas y obstáculos.
- **Tres algoritmos de rutas intercambiables**, implementados desde cero:
  - **A\*** con heurística octil y movimiento en 8 direcciones sin cortar esquinas.
  - **Dijkstra**, equivalente a A\* sin heurística.
  - **BFS**, que minimiza el número de pasos sin considerar costos.
- **Modelo de personas**: velocidades distintas (0.9 a 1.7 m/s), tiempo de reacción, capacidad por celda y puertas como cuello de botella (una persona a la vez).
- **Selección inteligente de salida**: puntaje = costo de la ruta + *k* × (personas asignadas / ancho de la salida). El peso *k* se ajusta desde la interfaz.
- **Replanificación** automática cuando una ruta se bloquea o hay congestión.
- **Simulación reproducible**: misma semilla y mismo plano producen las mismas personas.
- **Vista 2D o 2.5D isométrica**, con opciones para mostrar rutas, mapa de calor de esperas y etiquetas.
- **Estadísticas en vivo** y **reportes** con gráficas (Chart.js): evacuación vs. tiempo, uso de cada salida y comparación de corridas guardadas.
- **Benchmark** entre algoritmos, deshacer/rehacer y guardado de escenarios en el navegador (LocalStorage).

## Cómo ejecutarlo

No requiere instalar dependencias, pero **no funciona abriendo `index.html` con doble clic**: usa módulos ES y el navegador los bloquea con `file://`. Sírvelo con un servidor local:

```bash
# con Python
python -m http.server 8000

# o con Node
npx serve
```

Luego abre `http://localhost:8000/` en un navegador moderno. Si algo no carga, abre `http://localhost:8000/diagnostico.html` para revisar qué módulo falla.

## Uso rápido

1. Dibuja un edificio **cerrado** con las herramientas (atajos `1` a `6`): pared, habitación, puerta, salida, obstáculo y borrar. Las salidas son el único acceso al exterior.
2. Abre **Configuración** y elige número de personas, semilla, algoritmo y peso de congestión *k*.
3. Pulsa **play**. Puedes cambiar la velocidad (0.5× a 8×) y pausar en cualquier momento.
4. Revisa **Reportes** para ver gráficas y comparar corridas. Usa `Ctrl+Z` / `Ctrl+Y` para deshacer y rehacer en el editor.

## Estructura del proyecto

```
nexo/
├── index.html
├── diagnostico.html          # revisa que los módulos carguen bien
├── css/styles.css
├── lib/chart.umd.min.js      # Chart.js 4.4.7
└── js/
    ├── main.js               # punto de entrada y bucle de animación
    ├── algorithms/           # A*, Dijkstra, BFS y cola de prioridad
    ├── simulator/            # motor, cuadrícula, render, historial y parámetros
    ├── entities/             # personas y salidas
    ├── analytics/            # estadísticas y gráficas
    └── ui/                   # barra de herramientas, controles, ayuda y reportes
```

## Parámetros del modelo

Los valores físicos viven en `js/simulator/config.js` y se pueden ajustar: tamaño de celda (0.5 m), paso de simulación (0.1 s), capacidad por celda y por puerta, y tiempos de espera antes de replanificar.

## Tecnologías

JavaScript (ES modules), HTML5 Canvas, CSS y [Chart.js](https://www.chartjs.org/).

## Licencia

Distribuido bajo licencia MIT. Consulta el archivo [LICENSE](LICENSE).