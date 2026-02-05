/**
 * =====================================================================
 * EJERCICIO 6: SIMULADOR DE DELIVERY
 * =====================================================================
 *
 * OBJETIVO DIDACTICO:
 * Este ejercicio integra multiples conceptos avanzados de Angular y TypeScript
 * en un caso de uso real: simular el flujo de un pedido de delivery desde la
 * seleccion del plato hasta la entrega.
 *
 * CONCEPTOS QUE SE ENSENAN:
 *
 * 1. LIFECYCLE HOOK - OnDestroy:
 *    Angular tiene "ganchos de ciclo de vida" (lifecycle hooks) que nos permiten
 *    ejecutar codigo en momentos especificos de la vida de un componente.
 *    OnDestroy se ejecuta justo ANTES de que Angular destruya el componente.
 *    Es CRITICO para limpiar recursos como timers, suscripciones, etc.
 *
 * 2. setInterval / clearInterval con Signals:
 *    setInterval() ejecuta una funcion repetidamente cada X milisegundos.
 *    clearInterval() detiene ese temporizador. Combinamos esto con signals
 *    para actualizar la UI reactivamente en cada "tick" del timer.
 *
 * 3. Type Aliases (Alias de Tipo) - EstadoPedido:
 *    TypeScript nos permite crear nombres personalizados para tipos complejos
 *    usando 'type'. Esto hace el codigo mas legible y seguro.
 *
 * 4. Maquina de Estados con String Literal Types:
 *    El pedido pasa por estados definidos: seleccionando -> preparando ->
 *    en-camino -> entregado. Usar string literals como tipos garantiza que
 *    SOLO esos valores son validos (el compilador rechaza cualquier otro).
 *
 * 5. Computed con Switch:
 *    Usamos computed() con un switch para mapear cada estado a su
 *    representacion visual (texto, icono, color). El computed se recalcula
 *    AUTOMATICAMENTE cuando el estado cambia.
 *
 * 6. Signals Nullable (Plato | null):
 *    Un signal puede contener null, indicando "ningun valor seleccionado".
 *    Esto es comun para representar selecciones opcionales del usuario.
 *
 * 7. Operador ! (Non-null Assertion):
 *    Cuando SABEMOS que un valor no es null (porque ya lo verificamos),
 *    usamos ! para decirle a TypeScript "confía en mí, esto no es null".
 *
 * 8. Simulacion basada en Timer:
 *    Usamos setInterval para simular el paso del tiempo en un pedido real,
 *    actualizando progreso y estados automaticamente cada segundo.
 * =====================================================================
 */

// =====================================================================
// IMPORTACIONES
// =====================================================================

/**
 * Component: Decorador fundamental para definir componentes Angular.
 *
 * signal: Funcion para crear signals - variables reactivas que notifican
 *         a Angular cuando cambian para actualizar la vista automaticamente.
 *
 * computed: Crea un signal derivado/calculado que se recalcula automaticamente
 *           cuando alguno de los signals que lee internamente cambia.
 *           Es como una "formula de Excel" - si cambia una celda referenciada,
 *           el resultado se recalcula solo.
 *
 * OnDestroy: INTERFAZ de lifecycle hook. Al implementarla, Angular nos obliga
 *            a definir el metodo ngOnDestroy(). Este metodo se ejecuta cuando
 *            el componente va a ser destruido (ej: cuando el usuario navega
 *            a otra pagina). Es el lugar correcto para LIMPIAR recursos.
 *            Sin esto, los setInterval seguirian corriendo en memoria
 *            incluso despues de que el componente desaparezca de la pantalla.
 */
import { Component, signal, computed, OnDestroy } from '@angular/core';

/**
 * CommonModule: Modulo que provee directivas comunes de Angular como
 * NgClass, NgStyle, NgIf, NgFor, etc. En versiones anteriores de Angular
 * era necesario para muchas funcionalidades basicas del template.
 * NOTA: Con la nueva sintaxis de control flow (@if, @for) en Angular 17+
 * y el binding directo de [class] y [style], este import podria no ser
 * estrictamente necesario, pero se incluye por compatibilidad.
 */
import { CommonModule } from '@angular/common';

// =====================================================================
// INTERFACES - Definicion de la forma de los datos
// =====================================================================

/**
 * INTERFACE Plato:
 * Define la estructura exacta que debe tener cada plato del menu.
 * TypeScript usa interfaces para "describir la forma" de un objeto.
 * Si intentamos crear un objeto Plato sin alguna de estas propiedades,
 * TypeScript nos dara un ERROR en tiempo de compilacion.
 */
interface Plato {
  id: number;                // Identificador unico - necesario para el 'track' en @for
  nombre: string;            // Nombre del plato que se muestra al usuario
  descripcion: string;       // Descripcion detallada del plato
  precio: number;            // Precio en dolares (tipo number, no string)
  imagen: string;            // Emoji que representa visualmente al plato
  tiempoPreparacion: number; // Tiempo total en SEGUNDOS (preparacion + envio)
}

// =====================================================================
// TYPE ALIAS - Alias de tipo para los estados del pedido
// =====================================================================

/**
 * TYPE ALIAS - EstadoPedido:
 *
 * 'type' en TypeScript crea un ALIAS (nombre alternativo) para un tipo.
 * Aqui usamos UNION TYPES (tipos union) con STRING LITERAL TYPES
 * (tipos de cadena literal).
 *
 * EXPLICACION DETALLADA:
 *
 * - String Literal Type: Un tipo que SOLO acepta un string especifico.
 *   Por ejemplo, 'preparando' como tipo solo acepta el valor 'preparando',
 *   no acepta 'Preparando' ni 'PREPARANDO' ni cualquier otro string.
 *
 * - Union Type (|): El operador | combina multiples tipos en uno.
 *   EstadoPedido acepta CUALQUIERA de los 4 valores, pero NINGUNO mas.
 *
 * FLUJO DE LA MAQUINA DE ESTADOS:
 *   'seleccionando' --> 'preparando' --> 'en-camino' --> 'entregado'
 *        (inicio)      (cocinando)     (delivery)      (final)
 *
 * VENTAJA: Si escribimos estadoPedido.set('preparamdo') (con typo),
 * TypeScript nos dara un ERROR inmediato. Esto previene bugs silenciosos.
 *
 * COMPARACION con alternativas:
 * - Sin type alias: signal<string>('seleccionando') --> acepta CUALQUIER string, no hay seguridad
 * - Con enum: enum EstadoPedido { Seleccionando, Preparando... } --> mas verboso, genera codigo JS
 * - Con type alias: EQUILIBRIO perfecto entre seguridad y simplicidad
 */
type EstadoPedido = 'seleccionando' | 'preparando' | 'en-camino' | 'entregado';

// =====================================================================
// COMPONENTE PRINCIPAL
// =====================================================================

/**
 * @Component - Decorador que convierte esta clase en un componente Angular.
 *
 * - selector: 'app-delivery-simulator' - etiqueta HTML para usar este componente
 *   Ejemplo: <app-delivery-simulator></app-delivery-simulator>
 *
 * - standalone: true - El componente se gestiona solo, sin necesidad de
 *   declararlo en un NgModule. Es el patron recomendado desde Angular 15+.
 *
 * - imports: [CommonModule] - Dependencias que necesita este componente.
 *   NOTA IMPORTANTE: A diferencia de otros ejercicios, aqui NO necesitamos
 *   FormsModule porque no tenemos ningun input de texto ni [(ngModel)].
 *   Toda la interaccion es mediante clicks (seleccionar plato, botones).
 *
 * - templateUrl: Ruta al archivo HTML del template.
 * - styleUrl: Ruta al archivo CSS de estilos.
 */
@Component({
  selector: 'app-delivery-simulator',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './delivery-simulator.html',
  styleUrl: './delivery-simulator.css'
})

/**
 * 'implements OnDestroy':
 *
 * CONCEPTO - LIFECYCLE HOOKS (Ganchos de ciclo de vida):
 * Angular gestiona el ciclo de vida de cada componente:
 *   1. Lo CREA (constructor, ngOnInit)
 *   2. Lo ACTUALIZA (ngOnChanges, ngDoCheck)
 *   3. Lo DESTRUYE (ngOnDestroy) <-- Este es el que usamos aqui
 *
 * 'implements OnDestroy' es un CONTRATO con TypeScript:
 * Le decimos "esta clase SE COMPROMETE a implementar el metodo ngOnDestroy()".
 * Si olvidamos definir ese metodo, TypeScript nos dara un error.
 *
 * POR QUE ES NECESARIO AQUI:
 * Nuestro componente usa setInterval(), que crea un timer que se ejecuta
 * indefinidamente. Si el usuario navega a otra pagina y Angular destruye
 * este componente, el setInterval SIGUE CORRIENDO en memoria (memory leak).
 * Con ngOnDestroy, limpiamos el timer al momento de la destruccion.
 */
export class DeliverySimulator implements OnDestroy {

  // ===================================================================
  // SIGNALS - Estado reactivo del componente
  // ===================================================================

  /**
   * Signal: platos
   *
   * Contiene el ARRAY de platos disponibles en el menu.
   * Tipo: signal<Plato[]> - un signal que contiene un array de objetos Plato.
   *
   * Cada plato tiene: id, nombre, descripcion, precio, imagen (emoji),
   * y tiempoPreparacion (en segundos, que incluye preparacion + envio).
   *
   * Es un signal (no una variable normal) para que Angular pueda rastrearlo
   * y actualizar la vista si en el futuro agregaramos/quitaramos platos.
   */
  platos = signal<Plato[]>([
    { id: 1, nombre: 'Pizza Margherita', descripcion: 'Pizza clasica con tomate, mozzarella y albahaca', precio: 12.99, imagen: '🍕', tiempoPreparacion: 9 },
    { id: 2, nombre: 'Hamburguesa Deluxe', descripcion: 'Hamburguesa con queso, lechuga, tomate y papas fritas', precio: 10.99, imagen: '🍔', tiempoPreparacion: 9 },
    { id: 3, nombre: 'Sushi Variado', descripcion: 'Seleccion de 20 piezas de sushi premium', precio: 24.99, imagen: '🍣', tiempoPreparacion: 9 },
    { id: 4, nombre: 'Pasta Carbonara', descripcion: 'Pasta con salsa carbonara y bacon', precio: 13.99, imagen: '🍝', tiempoPreparacion: 9 }
  ]);

  /**
   * Signal: platoSeleccionado (NULLABLE)
   *
   * Tipo: signal<Plato | null> - puede contener un Plato O null.
   * Valor inicial: null (ningun plato seleccionado).
   *
   * CONCEPTO - NULLABLE SIGNALS:
   * Cuando un signal puede "no tener valor", usamos el tipo union con null.
   * Plato | null significa: "esto es un Plato, o es null".
   *
   * Esto nos OBLIGA a verificar si es null antes de usar sus propiedades.
   * No podemos hacer platoSeleccionado().nombre directamente porque
   * TypeScript sabe que podria ser null y null no tiene .nombre.
   *
   * Para acceder a las propiedades tenemos dos opciones:
   * - Optional chaining (?): platoSeleccionado()?.nombre --> undefined si es null
   * - Non-null assertion (!): platoSeleccionado()!.nombre --> "confio que no es null"
   */
  platoSeleccionado = signal<Plato | null>(null);

  /**
   * Signal: estadoPedido (tipado con el TYPE ALIAS)
   *
   * Tipo: signal<EstadoPedido> - SOLO acepta los 4 valores definidos arriba.
   * Valor inicial: 'seleccionando' - el usuario esta eligiendo su plato.
   *
   * Este signal es el CORAZON de la maquina de estados. Todo el flujo
   * de la aplicacion depende de su valor:
   * - 'seleccionando': Se muestra el menu de platos
   * - 'preparando': Se muestra la barra de progreso, fase de cocina
   * - 'en-camino': Se muestra la barra de progreso, fase de envio
   * - 'entregado': Se muestra mensaje de exito y boton de nuevo pedido
   *
   * Si intentaramos: this.estadoPedido.set('invalido')
   * TypeScript nos daria ERROR porque 'invalido' no es un EstadoPedido.
   */
  estadoPedido = signal<EstadoPedido>('seleccionando');

  /**
   * Signal: progreso
   *
   * Tipo inferido: signal<number> (TypeScript infiere el tipo del valor inicial 0).
   * Representa el porcentaje de progreso del pedido (0 a 100).
   *
   * Se divide en dos fases:
   * - 0% a 60%: Fase de preparacion (cocina)
   * - 60% a 100%: Fase de envio (delivery)
   *
   * Este valor se usa directamente en el template para el ancho de la
   * barra de progreso: [style.width.%]="progreso()"
   */
  progreso = signal(0);

  /**
   * Signal: tiempoRestante
   *
   * Tipo inferido: signal<number> - segundos restantes para completar el pedido.
   * Empieza en el tiempoPreparacion del plato y se decrementa cada segundo.
   * Se muestra en el template como "Xs restantes".
   */
  tiempoRestante = signal(0);

  // ===================================================================
  // PROPIEDAD PRIVADA - Referencia al intervalo del timer
  // ===================================================================

  /**
   * intervalo: Almacena la REFERENCIA al setInterval activo.
   *
   * TIPO EXPLICADO - ReturnType<typeof setInterval> | null:
   *
   * - typeof setInterval: Obtiene el TIPO de la funcion setInterval
   * - ReturnType<...>: Extrae el tipo que RETORNA esa funcion
   * - En navegadores, setInterval retorna un 'number' (ID del timer)
   * - En Node.js, retorna un objeto 'NodeJS.Timeout'
   * - ReturnType<typeof setInterval> funciona CORRECTAMENTE en ambos entornos
   *   sin que nosotros tengamos que preocuparnos por cual es.
   *
   * - | null: Puede ser null cuando no hay ningún timer activo.
   *
   * POR QUE ES PRIVATE:
   * Solo este componente necesita acceder al intervalo. El template y
   * otros componentes no deben poder manipularlo directamente.
   *
   * POR QUE GUARDAMOS LA REFERENCIA:
   * Para poder llamar clearInterval(this.intervalo) y DETENER el timer.
   * Sin esta referencia, el timer correria eternamente sin forma de pararlo.
   */
  private intervalo: ReturnType<typeof setInterval> | null = null;

  // ===================================================================
  // COMPUTED SIGNALS - Valores derivados/calculados
  // ===================================================================

  /**
   * Computed: estadoActual
   *
   * CONCEPTO - COMPUTED CON SWITCH (Maquina de estados visual):
   *
   * Este computed MAPEA cada estado del pedido a su representacion visual.
   * Cada vez que estadoPedido() cambia, este computed se recalcula
   * automaticamente y retorna un objeto con { texto, icono, color }.
   *
   * El SWITCH es perfecto aqui porque:
   * 1. Tenemos un numero FINITO y CONOCIDO de estados (4 exactos)
   * 2. Cada estado necesita un mapeo diferente
   * 3. TypeScript verifica que cubramos TODOS los casos (exhaustiveness check)
   *    Si agregaramos un nuevo estado a EstadoPedido sin agregar su case aqui,
   *    TypeScript nos avisaria del error.
   *
   * COMO SE USA EN EL TEMPLATE:
   * - {{ estadoActual().icono }} --> muestra el emoji del estado actual
   * - {{ estadoActual().texto }} --> muestra el texto descriptivo
   * - [style.background-color]="estadoActual().color" --> color de la barra
   *
   * NOTA: Retornamos OBJETOS directamente desde cada case con la sintaxis
   * abreviada de return { ... }. No necesitamos break porque return sale
   * del switch inmediatamente.
   */
  estadoActual = computed(() => {
    const estado = this.estadoPedido();
    switch (estado) {
      case 'seleccionando': return { texto: 'Selecciona tu plato', icono: '🍽️', color: '#9e9e9e' };
      case 'preparando': return { texto: 'Preparando tu pedido', icono: '👨‍🍳', color: '#ff9800' };
      case 'en-camino': return { texto: 'En camino', icono: '🏍️', color: '#2196F3' };
      case 'entregado': return { texto: 'Entregado!', icono: '✅', color: '#4CAF50' };
    }
  });

  /**
   * Computed: puedeOrdenar
   *
   * Retorna true si hay un plato seleccionado, false si es null.
   * Se usa en el template para:
   * - [disabled]="!puedeOrdenar()" --> deshabilitar el boton si no hay plato
   * - @if (puedeOrdenar()) --> mostrar texto condicional en el boton
   *
   * Es un computed porque DEPENDE de platoSeleccionado(). Cada vez que
   * el usuario selecciona o deselecciona un plato, este valor se recalcula.
   *
   * NOTA: Comparamos con !== null en lugar de solo hacer !!this.platoSeleccionado()
   * para ser EXPLICITOS sobre lo que estamos verificando.
   */
  puedeOrdenar = computed(() => this.platoSeleccionado() !== null);

  // ===================================================================
  // METODOS PUBLICOS - Acciones del usuario
  // ===================================================================

  /**
   * seleccionarPlato(plato):
   *
   * Se ejecuta cuando el usuario hace click en una tarjeta de plato.
   * Simplemente establece el signal platoSeleccionado con el plato clickeado.
   *
   * signal.set(valor): Reemplaza completamente el valor actual del signal.
   * Es diferente de signal.update() que recibe una funcion transformadora.
   *
   * Al cambiar platoSeleccionado, automaticamente:
   * - puedeOrdenar se recalcula (computed)
   * - El template se actualiza mostrando la seleccion
   * - El boton de ordenar se habilita
   */
  seleccionarPlato(plato: Plato) {
    this.platoSeleccionado.set(plato);
  }

  /**
   * realizarPedido():
   *
   * Se ejecuta cuando el usuario presiona el boton "Realizar Pedido".
   * Inicia todo el flujo de la simulacion.
   *
   * PASO 1 - Null Guard (guardia contra null):
   * if (!this.platoSeleccionado()) return;
   * Si no hay plato seleccionado, salimos inmediatamente.
   * Esto es una verificacion de seguridad aunque el boton deberia
   * estar deshabilitado si no hay plato seleccionado.
   *
   * PASO 2 - Non-null Assertion Operator (!):
   * const plato = this.platoSeleccionado()!;
   * El ! al final le dice a TypeScript: "YO SE que esto no es null".
   * Podemos usarlo con confianza porque JUSTO verificamos en el paso 1.
   * Sin el !, TypeScript diria: "esto podria ser null, no puedes acceder a .tiempoPreparacion"
   *
   * PASO 3 - Cambiar estado y configurar timer:
   * Cambiamos a 'preparando', reseteamos progreso a 0,
   * establecemos el tiempo restante, e iniciamos la simulacion.
   *
   * NOTA sobre el encadenamiento: Llamamos a this.iniciarSimulacion()
   * al final, que es un metodo privado que maneja toda la logica del timer.
   * Esto separa las RESPONSABILIDADES: realizarPedido configura el estado
   * inicial, iniciarSimulacion maneja la mecanica del timer.
   */
  realizarPedido() {
    if (!this.platoSeleccionado()) return;
    const plato = this.platoSeleccionado()!;
    this.estadoPedido.set('preparando');
    this.progreso.set(0);
    this.tiempoRestante.set(plato.tiempoPreparacion);
    this.iniciarSimulacion();
  }

  // ===================================================================
  // METODO PRIVADO - Logica del timer de simulacion
  // ===================================================================

  /**
   * iniciarSimulacion() - EL METODO MAS IMPORTANTE DEL EJERCICIO
   *
   * Este metodo crea un temporizador (setInterval) que se ejecuta cada
   * 1000ms (1 segundo) y simula el progreso de un pedido de delivery.
   *
   * CONCEPTO - setInterval:
   * setInterval(callback, milisegundos) ejecuta la funcion callback
   * REPETIDAMENTE cada X milisegundos. Retorna un ID que podemos usar
   * para detenerlo con clearInterval(id).
   *
   * ESTRUCTURA DE LA SIMULACION:
   * El tiempo total se divide en dos fases:
   * - Fase 1 (60% de la barra): PREPARACION en cocina
   *   Dura Math.floor(tiempoTotal * 0.6) segundos
   * - Fase 2 (40% de la barra): EN CAMINO (delivery)
   *   Dura el resto del tiempo
   *
   * Ejemplo con tiempoTotal = 9 segundos:
   * - tiempoPreparacion = Math.floor(9 * 0.6) = 5 segundos (0% a 60%)
   * - tiempoEnCamino = 9 - 5 = 4 segundos (60% a 100%)
   *
   * COMO FUNCIONA CADA "TICK" (cada segundo):
   * 1. Incrementamos segundosTranscurridos
   * 2. Decrementamos tiempoRestante con signal.update()
   * 3. Calculamos en que fase estamos y actualizamos progreso + estado
   * 4. Si terminamos, limpiamos el intervalo
   *
   * SIGNAL.UPDATE() vs SIGNAL.SET():
   * - set(valor): Reemplaza el valor --> this.progreso.set(50)
   * - update(fn): Transforma el valor actual --> this.tiempoRestante.update(t => t - 1)
   *   La funcion recibe el valor actual (t) y retorna el nuevo valor (t - 1).
   *   Es mas seguro cuando el nuevo valor DEPENDE del valor anterior.
   *
   * LIMPIEZA AL FINALIZAR:
   * Cuando segundosTranscurridos > tiempoTotal, el pedido esta entregado.
   * DEBEMOS llamar clearInterval para detener el timer. Si no lo hacemos,
   * la funcion seguiria ejecutandose cada segundo infinitamente.
   */
  private iniciarSimulacion() {
    // Limpieza preventiva: si ya habia un timer corriendo, lo detenemos
    if (this.intervalo) clearInterval(this.intervalo);

    // Obtenemos los datos del plato (usamos ! porque ya verificamos en realizarPedido)
    const plato = this.platoSeleccionado()!;
    const tiempoTotal = plato.tiempoPreparacion;

    // Calculamos cuantos segundos dura la fase de preparacion (60% del tiempo total)
    const tiempoPreparacion = Math.floor(tiempoTotal * 0.6);

    // Contador local (NO es un signal porque no necesita actualizar la vista directamente)
    let segundosTranscurridos = 0;

    // ---- INICIO DEL SETINTERVAL ----
    // Guardamos la referencia en this.intervalo para poder limpiarlo despues
    this.intervalo = setInterval(() => {
      // Cada segundo que pasa:
      segundosTranscurridos++;

      // Decrementamos el tiempo restante usando update (depende del valor anterior)
      this.tiempoRestante.update(t => t - 1);

      // FASE 1: PREPARACION (segundos 1 a tiempoPreparacion)
      // La barra avanza de 0% a 60%
      if (segundosTranscurridos <= tiempoPreparacion) {
        this.estadoPedido.set('preparando');
        // Calculo: (segundos transcurridos / segundos de preparacion) * 60
        // Ejemplo: (3/5) * 60 = 36% de la barra
        this.progreso.set((segundosTranscurridos / tiempoPreparacion) * 60);
      }
      // FASE 2: EN CAMINO (segundos tiempoPreparacion+1 a tiempoTotal)
      // La barra avanza de 60% a 100%
      else if (segundosTranscurridos <= tiempoTotal) {
        this.estadoPedido.set('en-camino');
        const tiempoEnCamino = tiempoTotal - tiempoPreparacion;   // Duracion total de esta fase
        const segundosEnCamino = segundosTranscurridos - tiempoPreparacion; // Cuantos segundos llevamos en esta fase
        // Calculo: 60 + (progreso dentro de esta fase * 40)
        // Ejemplo: 60 + (2/4 * 40) = 60 + 20 = 80% de la barra
        this.progreso.set(60 + ((segundosEnCamino / tiempoEnCamino) * 40));
      }
      // FASE FINAL: ENTREGADO (cuando pasamos el tiempo total)
      else {
        this.estadoPedido.set('entregado');
        this.progreso.set(100);
        // CRITICO: Detenemos el timer porque ya termino la simulacion
        // Sin esto, el callback seguiria ejecutandose cada segundo para siempre
        if (this.intervalo) clearInterval(this.intervalo);
      }
    }, 1000); // 1000ms = 1 segundo entre cada ejecucion
    // ---- FIN DEL SETINTERVAL ----
  }

  /**
   * cancelarPedido():
   *
   * Se ejecuta cuando el usuario presiona "Cancelar Pedido" durante
   * la preparacion o el envio.
   *
   * PASO 1: Detener el timer INMEDIATAMENTE con clearInterval.
   * Si no lo detenemos primero, el timer podria ejecutar un "tick" mas
   * y sobreescribir nuestro estado reseteado.
   *
   * PASO 2: Resetear todos los signals al estado inicial con resetear().
   */
  cancelarPedido() {
    if (this.intervalo) clearInterval(this.intervalo);
    this.resetear();
  }

  /**
   * hacerNuevoPedido():
   *
   * Se ejecuta cuando el usuario presiona "Hacer Nuevo Pedido" despues
   * de una entrega exitosa.
   *
   * Es un ALIAS (nombre alternativo) para resetear().
   * Existe como metodo separado para que el template sea mas LEGIBLE:
   *   (click)="hacerNuevoPedido()" es mas claro que (click)="resetear()"
   *
   * Ademas, resetear() es private, asi que no puede ser llamado desde
   * el template directamente. hacerNuevoPedido() es publico.
   */
  hacerNuevoPedido() {
    this.resetear();
  }

  // ===================================================================
  // METODO PRIVADO - Reseteo completo del estado
  // ===================================================================

  /**
   * resetear() - PRIVATE:
   *
   * PATRON DE DISENO: Metodo centralizado de reseteo.
   * En lugar de repetir el codigo de reseteo en cancelarPedido(),
   * hacerNuevoPedido(), y potencialmente otros metodos, tenemos
   * UN SOLO lugar que resetea TODO.
   *
   * Es PRIVATE porque:
   * 1. Solo lo usamos internamente en este componente
   * 2. No queremos que el template lo llame directamente
   * 3. Los metodos publicos (cancelarPedido, hacerNuevoPedido) son
   *    la "interfaz publica" que tiene nombres mas descriptivos
   *
   * RESETEA TODOS LOS SIGNALS a sus valores iniciales:
   * - platoSeleccionado -> null (ningun plato elegido)
   * - estadoPedido -> 'seleccionando' (volvemos a la vista del menu)
   * - progreso -> 0 (barra vacia)
   * - tiempoRestante -> 0 (sin countdown)
   *
   * Y LIMPIA el intervalo si existe para evitar memory leaks.
   */
  private resetear() {
    this.platoSeleccionado.set(null);
    this.estadoPedido.set('seleccionando');
    this.progreso.set(0);
    this.tiempoRestante.set(0);
    if (this.intervalo) clearInterval(this.intervalo);
  }

  // ===================================================================
  // LIFECYCLE HOOK - ngOnDestroy
  // ===================================================================

  /**
   * ngOnDestroy() - LIFECYCLE HOOK CRITICO:
   *
   * Este metodo es llamado AUTOMATICAMENTE por Angular justo ANTES
   * de destruir el componente (ej: cuando el usuario navega a otra ruta).
   *
   * PROPOSITO: Limpiar el setInterval para evitar MEMORY LEAKS.
   *
   * QUE ES UN MEMORY LEAK (fuga de memoria):
   * Si el usuario navega a otra pagina, Angular destruye este componente
   * y lo remueve del DOM. PERO el setInterval sigue corriendo en
   * segundo plano porque es una API del NAVEGADOR, no de Angular.
   * El callback intentaria actualizar signals de un componente que
   * ya no existe, desperdiciando CPU y memoria.
   *
   * QUE PASA SI OLVIDAMOS ngOnDestroy:
   * 1. El timer sigue ejecutandose cada segundo
   * 2. Cada vez que el usuario entra y sale del componente, se crea
   *    un NUEVO timer sin destruir el anterior
   * 3. Despues de 10 visitas, tendriamos 10 timers corriendo simultaneamente
   * 4. La aplicacion se vuelve cada vez mas lenta (memory leak)
   *
   * REGLA DE ORO: Si tu componente crea algo "persistente" (timers,
   * suscripciones, event listeners, WebSocket connections), SIEMPRE
   * debes limpiarlo en ngOnDestroy.
   */
  ngOnDestroy() {
    if (this.intervalo) clearInterval(this.intervalo);
  }
}
