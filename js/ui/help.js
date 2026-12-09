const HELP = {
  guide: { title: 'Guía rápida y Atajos de NEXO', body: `
    <p><b>NEXO</b> simula en un entorno <b>Low-Poly 3D</b> cómo evacúa un grupo de personas un edificio y mide el resultado en tiempo real. Se usa en cinco pasos:</p>
    <ol>
      <li><b>Construye el edificio (Panel izquierdo).</b> Dibuja paredes o habitaciones, coloca puertas entre cuartos y salidas de emergencia. El edificio debe estar <b>cerrado</b>: las salidas son el único acceso al exterior.</li>
      <li><b>Gira e inspecciona en 3D.</b> Mantén presionado el <b>Clic Derecho</b> y arrastra el mouse para girar el edificio 360° e inclinar la perspectiva como una esfera, así ninguna pared te tapará las puertas o salidas.</li>
      <li><b>Configura (Pestaña ⚙ Configuración).</b> Ajusta el número de personas, la semilla, el peso de congestión <i>k</i>, el algoritmo de ruta y el tamaño del plano.</li>
      <li><b>Pulsa ▶ Iniciar (Panel derecho).</b> Observa el movimiento de las personas, el radar octogonal de cuellos de botella y la bitácora de eventos en vivo.</li>
      <li><b>Compara (Pestaña 📊 Reportes).</b> Guarda cada corrida y cambia <b>una sola variable</b> entre corridas para analizar las gráficas.</li>
    </ol>

    <h4>Atajos de Teclado y Mouse</h4>
    <ul>
      <li><kbd>Clic Derecho</kbd> + arrastrar: <b>Girar cámara 3D</b> libremente (360° horizontal e inclinación vertical).</li>
      <li><kbd>Rueda del mouse</kbd> (girar): <b>Zoom</b> acercar / alejar (50% a 300%) hacia el puntero.</li>
      <li><kbd>Clic Central (Rueda)</kbd> o <kbd>Shift</kbd> + <kbd>Clic Der.</kbd>: <b>Mover cámara (Pan)</b> por el escenario.</li>
      <li><kbd>Q</kbd> / <kbd>E</kbd>: Girar el edificio a la izquierda / derecha.</li>
      <li><kbd>W</kbd> / <kbd>S</kbd>: Inclinar vista más desde arriba (cenital) / más a ras de suelo.</li>
      <li><kbd>1</kbd> a <kbd>6</kbd>: Seleccionar herramienta (Pared, Habitación, Puerta, Salida, Obstáculo, Borrar).</li>
      <li><kbd>Ctrl</kbd>+<kbd>Z</kbd> / <kbd>Ctrl</kbd>+<kbd>Y</kbd>: Deshacer y rehacer cambios en el plano.</li>
      <li><kbd>Esc</kbd>: Cancelar el trazo de una habitación o cerrar ventanas abiertas.</li>
    </ul>

    <h4>Colores en el escenario 3D</h4>
    <ul>
      <li><b>Personaje amarillo:</b> persona en espera (tiempo de reacción inicial).</li>
      <li><b>Personaje azul cian:</b> persona evacuando en movimiento.</li>
      <li><b>Personaje rojo:</b> persona atrapada sin ruta posible hacia ninguna salida.</li>
      <li><b>Octágono azul (<kbd>[P1] PERSONAS: X</kbd>):</b> radar que viaja automáticamente hacia el mayor cuello de botella activo.</li>
      <li><b>Celdas amarillas o rojas en el suelo:</b> mapa de calor de congestión (tiempo de espera acumulado).</li>
    </ul>
    <p class="note">NEXO es un prototipo educativo con un modelo simplificado; no sirve para certificar la seguridad de un edificio real.</p>` },

  camera: { title: 'Cámara Orbital 3D, Zoom y Navegación', body: `
    <p>El escenario de <b>NEXO</b> cuenta con una <b>Cámara Esférica 3D</b> que te permite observar y editar el edificio desde cualquier ángulo o altura:</p>
    <h4>Cómo girar el mundo en 3D</h4>
    <ul>
      <li><b>Con Clic Derecho (rápido):</b> mantén presionado el clic derecho en cualquier parte del mapa y mueve el mouse hacia los lados (gira 360°) o hacia arriba y abajo (cambia la inclinación desde vista a ras de piso hasta vista aérea).</li>
      <li><b>Botón <kbd>🕹 Orbitar</kbd> (con Clic Izquierdo):</b> actívalo en la barra inferior del mapa para girar la esfera usando el clic izquierdo sin pintar por accidente.</li>
      <li><b>Esfera Guía 3D (esquina superior derecha):</b> muestra la orientación actual de los ejes <kbd>X</kbd> (rojo), <kbd>Y</kbd> (verde) y <kbd>Z</kbd> (azul). También puedes arrastrar directamente dentro de esa esfera con el mouse.</li>
      <li><b>Con el teclado o botones:</b> usa <kbd>Q</kbd> / <kbd>E</kbd> (o <kbd>↶</kbd> / <kbd>↷</kbd>) para rotar horizontalmente, y <kbd>W</kbd> / <kbd>S</kbd> (o <kbd>↑</kbd> / <kbd>↓</kbd>) para cambiar la elevación.</li>
    </ul>
    <h4>Zoom y Desplazamiento (Pan)</h4>
    <ul>
      <li><b>Acercar / Alejar:</b> gira la rueda del ratón o usa los botones <kbd>−</kbd> y <kbd>+</kbd> (desde 50% hasta 300%).</li>
      <li><b>Desplazar el mapa:</b> mantén presionada la rueda del ratón (clic central) o <kbd>Shift</kbd> + <kbd>Clic Derecho</kbd> y arrastra.</li>
      <li><b>Restablecer vista (<kbd>⟲</kbd> / <kbd>45°</kbd> / <kbd>100%</kbd>):</b> regresa suavemente la cámara a su ángulo isométrico original de 45° y zoom al 100%.</li>
    </ul>` },

  tools: { title: 'Herramientas del constructor', body: `
    <p>Con ellas construyes el edificio en cualquier ángulo de rotación. Se activan con clic izquierdo o con las teclas <kbd>1</kbd> a <kbd>6</kbd>:</p>
    <ul>
      <li><b>Pared (<kbd>1</kbd>):</b> clic o arrastre continuo. Los muros contiguos se unen automáticamente en 3D con bisel superior y zócalo.</li>
      <li><b>Habitación (<kbd>2</kbd>):</b> arrastra un rectángulo para levantar sus 4 paredes de golpe (mínimo 3×3 celdas). Muestra las dimensiones en vivo y puedes cancelar antes de soltar con <kbd>Esc</kbd>.</li>
      <li><b>Puerta (<kbd>3</kbd>):</b> paso interno con luz amarilla (<kbd>P1</kbd>, <kbd>P2</kbd>…). <b>Solo cabe 1 persona a la vez</b>, por lo que forman cuellos de botella naturales.</li>
      <li><b>Salida (<kbd>4</kbd>):</b> salida de emergencia con luz verde (<kbd>S1</kbd>, <kbd>S2</kbd>…). Varias celdas juntas forman <b>una sola salida más ancha</b> con mayor capacidad de desalojo.</li>
      <li><b>Obstáculo (<kbd>5</kbd>):</b> bloque piramidal rojo que impide el paso. <b>Puedes colocarlos con la simulación corriendo</b> para bloquear accesos en vivo y forzar replanificaciones.</li>
      <li><b>Borrar (<kbd>6</kbd>):</b> elimina el elemento de la celda seleccionada.</li>
    </ul>
    <h4>Consejo al construir</h4>
    <p>Si una pared alta te tapa la celda donde quieres poner una puerta o salida, gira el edificio con <b>Clic Derecho + arrastrar</b> (o con las teclas <kbd>Q</kbd> / <kbd>E</kbd>) y sigue dibujando con total precisión.</p>
    <h4>Deshacer y rehacer</h4>
    <p>Usa <b>↶ Deshacer</b> y <b>↷ Rehacer</b> (o <kbd>Ctrl</kbd>+<kbd>Z</kbd> y <kbd>Ctrl</kbd>+<kbd>Y</kbd>) para recorrer hasta 100 acciones previas.</p>` },

  elements: { title: 'Modo de edición y elementos del plano', body: `
    <p>El interruptor <b>Modo de edición</b> cumple una doble función:</p>
    <ul>
      <li><b>Activado:</b> el clic izquierdo pinta o borra elementos en el plano con la herramienta seleccionada.</li>
      <li><b>Desactivado:</b> bloquea las herramientas de dibujo para evitar trazos accidentales y convierte automáticamente el <b>clic izquierdo en modo rotación 3D</b> para que inspecciones la simulación cómodamente.</li>
    </ul>
    <h4>Contadores del plano</h4>
    <p>Muestra el número total de celdas de cada tipo: paredes, puertas, salidas y obstáculos. Recuerda que debe existir <b>al menos una salida</b> en el perímetro de un edificio cerrado para que se generen personas.</p>` },

  sim: { title: 'Configuración de la simulación', body: `
    <p>Desde la pestaña superior <b>⚙ Configuración</b> ajustas los parámetros del experimento:</p>
    <ul>
      <li><b>Personas (1–300):</b> cantidad de agentes que aparecen dentro del edificio en celdas libres al azar.</li>
      <li><b>Semilla:</b> número que controla el generador aleatorio. Con la <b>misma semilla y el mismo plano</b> aparecen exactamente las mismas personas, en los mismos lugares, con las mismas velocidades (0.9 a 1.7 m/s) y tiempos de reacción (0 a 3 s). Así las comparaciones entre escenarios son 100% justas.</li>
      <li><b>Peso de congestión k:</b> define cuánto evitan las filas (ver botón "?" junto a <i>k</i>).</li>
      <li><b>Algoritmo de rutas:</b> selecciona entre A*, Dijkstra o BFS.</li>
      <li><b>Vista del escenario:</b> alterna entre <b>2.5D isométrica / orbital 3D</b> (con rotación esférica Low-Poly) y <b>2D plana</b> (vista cenital técnica).</li>
      <li><b>Casillas de visualización:</b> muestra u oculta las líneas de ruta A*, el mapa de calor de congestión y las etiquetas flotantes (<kbd>S1</kbd>…, <kbd>P1</kbd>…).</li>
    </ul>
    <p class="note">Cambiar el número de personas, la semilla o el algoritmo reinicia la simulación automáticamente.</p>` },

  k: { title: 'Peso de congestión (k)', body: `
    <p>Cuando una persona elige salida, el simulador calcula un puntaje para cada una y escoge el <b>menor</b>:</p>
    <p><code>puntaje = longitud de la ruta + k × (personas asignadas ÷ ancho de la salida)</code></p>
    <p>El primer término mide qué tan lejos queda la salida; el segundo mide qué tan llena está. <b>k define cuánto importa evitar la fila:</b></p>
    <ul>
      <li><b>k = 0:</b> todos van a la salida más cercana, aunque se forme un tapón enorme.</li>
      <li><b>k alto (ej. 2.0):</b> las personas reparten la carga entre todas las salidas disponibles, aunque caminen más metros.</li>
      <li><b>k = 0.5:</b> valor equilibrado por defecto.</li>
    </ul>
    <h4>Ejemplo ilustrativo</h4>
    <p>La salida S1 está a 20 celdas con 30 personas asignadas; la salida S2 está a 28 celdas con 5 asignadas, ambas de 2 celdas de ancho. Con <b>k = 0</b> elige S1 (20 vs 28). Con <b>k = 1</b>, S1 vale <code>20 + 30 ÷ 2 = 35</code> y S2 vale <code>28 + 5 ÷ 2 = 30.5</code>, por lo que prefiere ir a S2 para evitar el embudo.</p>` },

  algo: { title: 'Algoritmos de ruta', body: `
    <p>Los tres buscan el camino desde cada persona hacia una salida con movimiento en 8 direcciones y sin atravesar esquinas de muros:</p>
    <ul>
      <li><b>A* (A-Estrella):</b> encuentra la ruta óptima de menor distancia real usando una heurística (distancia en línea recta a la salida) para explorar muy pocos nodos. Además, toma en cuenta la congestión al replanificar.</li>
      <li><b>Dijkstra:</b> encuentra la misma ruta óptima que A*, pero expande la búsqueda en todas direcciones porque no usa heurística, explorando muchos más nodos.</li>
      <li><b>BFS (Anchura):</b> explora por capas y minimiza el número de <b>pasos</b> (celdas), no la distancia real en metros, e ignora la congestión al planificar.</li>
    </ul>
    <p>Puedes medir la diferencia exacta de rendimiento sobre tu edificio en <b>📊 Reportes → Comparar algoritmos</b>.</p>` },

  live: { title: 'Estadísticas y Radar de Congestión en vivo', body: `
    <p>Todos los indicadores provienen en tiempo real del motor de simulación de <b>NEXO</b>:</p>
    <ul>
      <li><b>Personas totales / Evacuadas / En proceso:</b> conteo actual, porcentaje completado y barra de progreso segmentada.</li>
      <li><b>Radar octogonal (<kbd>[P1] PERSONAS: X</kbd>):</b> aparece automáticamente al iniciar la simulación y se desplaza hacia el punto con mayor concentración y personas detenidas (ya sea una puerta <kbd>P1</kbd>, una salida <kbd>S1</kbd> o un pasillo estrecho).</li>
      <li><b>Métricas de ruta y congestión (desplegable):</b>
        <ul>
          <li><b>Distancia promedio:</b> metros caminados por persona evacuada (1 celda = 0.5 m).</li>
          <li><b>Replanificaciones:</b> recálculos de ruta separados en <i>bloq</i> (paso bloqueado) y <i>cong</i> (demasiada espera en una celda llena).</li>
          <li><b>Esperas por congestión:</b> veces que alguien tuvo que frenar porque la celda siguiente estaba llena (capacidad: 2 personas por celda normal; 1 en puertas).</li>
          <li><b>Sin ruta (atrapadas):</b> personas encerradas sin camino posible a ninguna salida.</li>
          <li><b>Nodos explorados y Cálculo:</b> trabajo acumulado de los algoritmos de búsqueda.</li>
        </ul>
      </li>
    </ul>` },

  usage: { title: 'Eventos recientes y uso de salidas', body: `
    <h4>Eventos recientes</h4>
    <p>Bitácora automática con marca de tiempo (<code>MM:SS</code>) que registra los sucesos clave de la corrida: apertura de flujo en salidas (<kbd>S1</kbd>…), cuellos de botella en puertas (<kbd>P1</kbd>…), replanificaciones y finalización del desalojo.</p>
    <h4>Uso de salidas</h4>
    <p>Muestra cuántas personas han salido por cada acceso:</p>
    <ul>
      <li><b>Cifras equilibradas:</b> buena distribución de salidas en el plano.</li>
      <li><b>Una salida concentra casi todo:</b> mala distribución; prueba subir el peso <i>k</i> o reubicar accesos.</li>
      <li><b>(bloqueada) en rojo:</b> salida tapada con obstáculos. Conserva el conteo de quienes lograron salir antes del bloqueo.</li>
    </ul>` },

  plan: { title: 'Tamaño del plano', body: `
    <p>Define cuántas columnas (10–80) y filas (10–50) tiene la cuadrícula. Cada celda equivale a <b>0.5 × 0.5 metros</b>, por lo que el plano inicial de 40×25 representa un edificio de <b>20 × 12.5 metros</b>.</p>
    <p>Al cambiar el tamaño se conserva lo dibujado dentro del área común; puedes deshacerlo con <kbd>Ctrl</kbd>+<kbd>Z</kbd>.</p>` },

  scenarios: { title: 'Escenarios (planos guardados)', body: `
    <p>Guarda y carga diseños de edificios completos en el navegador (paredes, puertas, salidas y obstáculos).</p>
    <h4>Cómo usarlo para experimentar</h4>
    <ol>
      <li>Guarda tu diseño original como <b>"Edificio Base"</b>.</li>
      <li>Modifícalo (por ejemplo, bloquea una salida o abre otra puerta) y guárdalo con otro nombre.</li>
      <li>Ejecuta ambos con la <b>misma semilla y número de personas</b> y compara sus resultados en la pestaña <b>📊 Reportes</b>.</li>
    </ol>` },

  controls: { title: 'Reloj, Controles y Cámara 3D', body: `
    <ul>
      <li><b>Tiempo transcurrido (MM:SS):</b> cronómetro digital en segundos simulados. Se detiene cuando evacúa la última persona con ruta válida.</li>
      <li><b>▶ Iniciar / ⏸ Pausar / ▶ Reanudar:</b> arranca, pausa o continúa la evacuación (también puedes usar el botón rápido <kbd>❚❚</kbd> arriba a la derecha).</li>
      <li><b>Reiniciar:</b> devuelve a todas las personas a su posición inicial sin borrar el plano.</li>
      <li><b>Velocidad (0.5× a 8×):</b> acelera o ralentiza la visualización sin alterar el resultado matemático.</li>
      <li><b>Controles de Cámara 3D (esquina inferior del mapa):</b> usa <kbd>🕹 Orbitar</kbd>, <kbd>↶</kbd> <kbd>↑</kbd> <kbd>↓</kbd> <kbd>↷</kbd> o el <b>Clic Derecho + arrastrar</b> para girar el edificio en 360° mientras corre la simulación.</li>
    </ul>` },

  results: { title: 'Panel de reportes y comparación', body: `
    <p>Aquí comparas distintos escenarios con datos reales de <b>NEXO</b>:</p>
    <ol>
      <li>Corre el escenario normal hasta que termine, escribe un nombre y pulsa <b>Guardar corrida</b>.</li>
      <li>Cambia una sola variable (tapa una salida, cambia el factor <i>k</i> o el algoritmo), vuelve a simular y guarda la nueva corrida.</li>
      <li>Las gráficas y la tabla compararán todas las corridas guardadas.</li>
    </ol>
    <p class="note">Usa siempre la misma semilla y el mismo número de personas para que la comparación sea justa.</p>` },

  chartLine: { title: 'Gráfica: Evacuación vs. tiempo', body: `
    <p>El eje horizontal muestra el tiempo simulado (s) y el vertical el porcentaje de personas evacuadas (%). La <b>línea azul con área iluminada</b> es la corrida actual; las líneas punteadas son las corridas guardadas.</p>
    <ul>
      <li><b>Pendiente más empinada:</b> evacuación más rápida y fluida.</li>
      <li><b>Tramos casi planos:</b> cuellos de botella severos o pasillos largos sin salidas cercanas.</li>
    </ul>` },

  chartUsage: { title: 'Gráfica: Uso de cada salida', body: `
    <p>Barras con la cantidad de personas que salieron por cada acceso (<kbd>S1</kbd>, <kbd>S2</kbd>…) en la corrida actual. Las salidas activas se muestran en verde y las bloqueadas con obstáculos aparecen en rojo.</p>` },

  chartCompare: { title: 'Gráfica: Comparación de escenarios', body: `
    <p>Por cada corrida guardada compara tres métricas: <b>Tiempo total (s)</b> en azul, <b>Distancia promedio (m)</b> en amarillo y <b>Replanificaciones</b> en violeta. Compara las barras del mismo color entre distintos escenarios.</p>` },

  runs: { title: 'Tabla de corridas guardadas', body: `
    <p>Resumen detallado de cada simulación guardada (se conserva en el navegador):</p>
    <ul>
      <li><b>Tiempo (s):</b> duración total del desalojo (<kbd>✔</kbd> completa, <kbd>⚠ *</kbd> incompleta).</li>
      <li><b>Dist. prom. (m):</b> distancia promedio caminada por persona.</li>
      <li><b>Replan. (bloq/cong):</b> recálculos de ruta por bloqueo o por congestión.</li>
      <li><b>Esperas y Pico en espera:</b> total de detenciones por celdas llenas y el máximo de personas esperando al mismo tiempo.</li>
      <li><b>Uso por salida:</b> desglose por cada salida (<kbd>S1: 20</kbd>).</li>
    </ul>` },

  bench: { title: 'Comparar algoritmos de ruta', body: `
    <p>Calcula al instante la ruta inicial de cada persona hacia su salida óptima usando <b>A*</b>, <b>Dijkstra</b> y <b>BFS</b> sobre tu plano actual:</p>
    <ul>
      <li><b>Nodos explorados (★):</b> celdas visitadas en total. Menos nodos significa mayor eficiencia algorítmica (resaltado en verde).</li>
      <li><b>Tiempo de cálculo (ms):</b> milisegundos empleados por tu equipo.</li>
      <li><b>Longitud prom. de ruta (m):</b> A* y Dijkstra encuentran la misma distancia mínima óptima; BFS puede dar rutas más largas porque minimiza pasos en vez de distancia.</li>
    </ul>` }
};

export class Help {
  constructor() {
    this.modal = document.getElementById('helpModal');
    this.title = document.getElementById('helpTitle');
    this.body = document.getElementById('helpBody');

    const zoomHud = document.getElementById('zoomHud');
    if (zoomHud && !zoomHud.querySelector('[data-help="camera"]')) {
      const sep = document.createElement('span');
      sep.className = 'hud-sep';
      const camHelpBtn = document.createElement('button');
      camHelpBtn.type = 'button';
      camHelpBtn.className = 'help-btn';
      camHelpBtn.dataset.help = 'camera';
      camHelpBtn.title = 'Ayuda: Cámara 3D, Rotación y Atajos';
      camHelpBtn.textContent = '?';
      zoomHud.appendChild(sep);
      zoomHud.appendChild(camHelpBtn);
    }

    document.addEventListener('click', e => {
      const trigger = e.target.closest('[data-help]');
      if (trigger) {
        e.preventDefault();
        this.open(trigger.dataset.help);
      } else if (e.target === this.modal) {
        this.close();
      }
    });

    document.getElementById('helpClose').addEventListener('click', () => this.close());
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !this.modal.hidden) {
        this.close();
        e.stopImmediatePropagation();
      }
    });
  }

  open(key) {
    const entry = HELP[key];
    if (!entry) return;
    this.title.textContent = entry.title;
    this.body.innerHTML = entry.body;
    this.modal.hidden = false;
    this.body.scrollTop = 0;
    document.getElementById('helpClose').focus();
  }

  close() {
    this.modal.hidden = true;
  }
}

export const HELP_KEYS = Object.keys(HELP);
