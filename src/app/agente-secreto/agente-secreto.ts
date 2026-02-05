/**
 * =====================================================================================
 * EJERCICIO 4: AGENTE SECRETO - Dashboard de Espias
 * =====================================================================================
 *
 * OBJETIVO DEL EJERCICIO:
 * -----------------------
 * Este ejercicio ensena a construir un sistema multi-pantalla (login -> dashboard)
 * utilizando UNICAMENTE signals y control de flujo del template, sin necesidad
 * de un router. Es un caso de uso realista que combina multiples conceptos de Angular.
 *
 * CONCEPTOS QUE SE PRACTICAN:
 * ---------------------------
 * 1. @if / @else if / @else  -->  Control de flujo para manejar 3 pantallas mutuamente
 *                                 excluyentes (bloqueado, login, dashboard) sin router.
 *
 * 2. (keyup.enter)           -->  Event binding de teclado: ejecuta una funcion cuando
 *                                 el usuario presiona la tecla Enter en un input.
 *
 * 3. [disabled]              -->  Property binding: desactiva un boton o input de forma
 *                                 reactiva basandose en el valor de un signal o computed.
 *
 * 4. setTimeout + signals    -->  Patron para mostrar alertas temporales en la UI que
 *                                 desaparecen automaticamente despues de N milisegundos.
 *
 * 5. FormsModule + ngModel   -->  Two-way binding con [(ngModel)] para sincronizar el
 *                                 valor de un input con un signal en tiempo real.
 *
 * 6. Patron reiniciar        -->  Restablecer multiples signals a su estado inicial,
 *                                 util para "logout", "reset", "limpiar formulario".
 *
 * 7. Interface TypeScript    -->  Tipado fuerte para los datos de las misiones,
 *                                 garantizando que cada objeto tenga la estructura correcta.
 *
 * 8. computed()              -->  Senales derivadas que se recalculan automaticamente
 *                                 cuando cambian las senales de las que dependen.
 *
 * FLUJO DE PANTALLAS:
 * -------------------
 *   [LOGIN] --codigo correcto--> [DASHBOARD]
 *   [LOGIN] --3 fallos--------> [BLOQUEADO]
 *   [BLOQUEADO] --admin-------> [LOGIN]
 *   [DASHBOARD] --cerrar------> [LOGIN]
 * =====================================================================================
 */

// =====================================================================================
// IMPORTS - Cada import trae funcionalidades especificas que necesitamos
// =====================================================================================

/**
 * Component  --> Decorador que marca una clase como componente Angular.
 *               Sin esto, Angular no sabe que esta clase es un componente.
 *
 * signal     --> Funcion para crear senales reactivas. Un signal es un contenedor
 *               de valor que notifica a Angular cuando cambia, para actualizar la UI.
 *               Es la alternativa moderna a las propiedades simples de clase.
 *
 * computed   --> Funcion para crear senales DERIVADAS (calculadas). Su valor se
 *               recalcula automaticamente cuando cambian los signals de los que depende.
 *               Es como una formula de Excel: si cambian las celdas de entrada,
 *               el resultado se actualiza solo.
 */
import { Component, signal, computed } from '@angular/core';

/**
 * CommonModule --> Modulo que exporta directivas comunes de Angular como NgClass,
 *                 NgStyle, etc. En componentes standalone, debemos importarlo
 *                 explicitamente si usamos alguna de estas directivas.
 *                 NOTA: Con el nuevo control de flujo (@if, @for), ya no se necesita
 *                 para *ngIf o *ngFor, pero puede ser util para otras directivas.
 */
import { CommonModule } from '@angular/common';

/**
 * FormsModule --> Modulo que habilita el uso de [(ngModel)] para two-way binding.
 *                SIN ESTE IMPORT, [(ngModel)] NO FUNCIONA.
 *                Este es uno de los errores mas comunes en Angular:
 *                olvidar importar FormsModule cuando se usa ngModel.
 *
 *                Diferencia con ReactiveFormsModule:
 *                - FormsModule       --> Template-driven forms (mas simple, usa ngModel)
 *                - ReactiveFormsModule --> Reactive forms (mas control, usa FormControl)
 */
import { FormsModule } from '@angular/forms';

// =====================================================================================
// INTERFACE - Definicion de tipos personalizados con TypeScript
// =====================================================================================

/**
 * MisionSecreta - Interface de TypeScript
 * ========================================
 * Una interface define la "forma" o "estructura" que debe tener un objeto.
 * NO genera codigo JavaScript (se elimina en compilacion), solo sirve para
 * que TypeScript nos ayude a detectar errores en tiempo de desarrollo.
 *
 * VENTAJAS de usar interfaces:
 * - Autocompletado en el IDE (VS Code sugiere .id, .nombre, etc.)
 * - Errores en tiempo de desarrollo si falta una propiedad
 * - Documentacion implicita: cualquier desarrollador sabe que datos tiene una mision
 *
 * EJEMPLO de error que previene:
 *   const mision: MisionSecreta = { id: 1, nombre: 'Test' };
 *   // ERROR: faltan 'nivel' y 'estado' --> TypeScript lo detecta antes de ejecutar
 *
 * NOTA: Tambien podriamos usar 'type' en vez de 'interface'. La diferencia principal
 * es que 'interface' se puede extender con 'extends' y declarar multiples veces
 * (declaration merging), mientras que 'type' es mas flexible para uniones y tuplas.
 */
interface MisionSecreta {
  id: number;       // Identificador unico de la mision (para track en @for)
  nombre: string;   // Nombre descriptivo de la mision (ej: 'Operacion Trueno')
  nivel: string;    // Nivel de peligro: 'Alto', 'Medio', 'Critico'
  estado: string;   // Estado actual: 'En Progreso', 'Pendiente', 'Completada'
}

// =====================================================================================
// COMPONENTE - Decorador @Component y clase del componente
// =====================================================================================

/**
 * @Component - Decorador que configura este componente Angular
 * =============================================================
 * Un decorador es una funcion especial de TypeScript (empieza con @) que
 * anade metadatos a una clase. Angular lee estos metadatos para saber
 * como crear, renderizar y comportarse el componente.
 */
@Component({
  /**
   * selector: 'app-agente-secreto'
   * --------------------------------
   * El nombre HTML que usaremos para insertar este componente en otros templates.
   * En el HTML padre escribimos: <app-agente-secreto />
   * Convencion Angular: siempre usa un prefijo (app-) para evitar conflictos
   * con elementos HTML nativos.
   */
  selector: 'app-agente-secreto',

  /**
   * standalone: true
   * ------------------
   * Indica que este componente es INDEPENDIENTE - no necesita pertenecer a un NgModule.
   * Los componentes standalone son la forma RECOMENDADA desde Angular 14+.
   * Ventaja: Cada componente declara sus propias dependencias, haciendo el codigo
   * mas modular, mas facil de entender y mas facil de tree-shake (eliminar codigo no usado).
   */
  standalone: true,

  /**
   * imports: [CommonModule, FormsModule]
   * --------------------------------------
   * Lista de modulos/componentes/directivas que este componente necesita.
   * Como es standalone, DEBE declarar aqui todo lo que usa en su template.
   *
   * - CommonModule --> Directivas comunes (NgClass, NgStyle, pipes como DatePipe, etc.)
   * - FormsModule  --> IMPRESCINDIBLE para usar [(ngModel)] en el template.
   *                    Sin esto, Angular lanzara un error:
   *                    "Can't bind to 'ngModel' since it isn't a known property of 'input'"
   *
   * PREGUNTA DE CLASE: Que pasa si quitamos FormsModule de aqui?
   * RESPUESTA: El input con [(ngModel)] dejara de funcionar y Angular mostrara
   * un error en consola indicando que no reconoce la directiva ngModel.
   */
  imports: [CommonModule, FormsModule],

  /**
   * templateUrl: ruta al archivo HTML del template.
   * styleUrl: ruta al archivo CSS de estilos (encapsulados por defecto).
   */
  templateUrl: './agente-secreto.html',
  styleUrl: './agente-secreto.css'
})
export class AgenteSecreto {

  // ===================================================================================
  // CONSTANTES - Valores que NUNCA cambian durante la ejecucion
  // ===================================================================================

  /**
   * CODIGO_CORRECTO y MAX_INTENTOS - Constantes de la clase
   * =========================================================
   * Usamos 'private readonly' para dos propositos:
   *
   * - private  --> Solo accesible dentro de esta clase. El template HTML NO puede
   *               leer estas propiedades directamente. Esto es buena practica para
   *               valores que son logica interna del componente.
   *
   * - readonly --> No se puede reasignar despues de la inicializacion.
   *               Si intentamos hacer this.CODIGO_CORRECTO = '008', TypeScript da error.
   *               Esto previene bugs donde accidentalmente cambiamos una constante.
   *
   * CONVENCION: Las constantes se escriben en MAYUSCULAS_CON_GUIONES_BAJOS
   * para distinguirlas visualmente de las variables normales.
   *
   * NOTA: Estas NO son signals porque su valor nunca cambia. No necesitan reactividad.
   * Usar signal para valores constantes seria innecesario y menos eficiente.
   */
  private readonly CODIGO_CORRECTO = '007';   // Codigo que el usuario debe ingresar
  private readonly MAX_INTENTOS = 3;          // Numero maximo de intentos antes del bloqueo

  // ===================================================================================
  // SIGNALS - Estado reactivo del componente
  // ===================================================================================
  // Cada signal representa una "pieza" del estado de la aplicacion.
  // Cuando un signal cambia, Angular actualiza SOLO las partes del template
  // que dependen de ese signal (actualizacion granular, muy eficiente).
  // ===================================================================================

  /**
   * codigoIngresado - Signal de tipo string
   * -----------------------------------------
   * Almacena lo que el usuario escribe en el input de codigo.
   * Se conecta al input mediante [(ngModel)]="codigoIngresado" en el template.
   *
   * [(ngModel)] con signals:
   * Angular 21 permite usar [(ngModel)] directamente con signals.
   * Cuando el usuario escribe, ngModel actualiza el signal automaticamente.
   * Cuando el signal cambia desde el codigo, el input se actualiza en la UI.
   * Esto es el "two-way binding" o enlace bidireccional.
   */
  codigoIngresado = signal('');

  /**
   * intentosFallidos - Signal de tipo number
   * ------------------------------------------
   * Cuenta cuantas veces el usuario ha ingresado un codigo incorrecto.
   * Se incrementa con .update(i => i + 1) cada vez que falla.
   * Cuando llega a MAX_INTENTOS (3), se activa el bloqueo del sistema.
   *
   * .update() vs .set():
   * - .set(5)           --> Establece un valor nuevo directamente
   * - .update(i => i+1) --> Calcula el nuevo valor BASADO en el valor actual
   *                         Esto es mas seguro cuando necesitamos el valor previo.
   */
  intentosFallidos = signal(0);

  /**
   * sistemaBloqueado - Signal de tipo boolean
   * -------------------------------------------
   * Controla si el sistema esta en estado de bloqueo (true) o no (false).
   * Cuando es true, el template muestra la PANTALLA 1 (pantalla de bloqueo)
   * usando @if (sistemaBloqueado()) en el HTML.
   * Este signal es el PRIMERO que se evalua en la cadena @if/@else if/@else,
   * por lo que tiene prioridad sobre las demas pantallas.
   */
  sistemaBloqueado = signal(false);

  /**
   * accesoPermitido - Signal de tipo boolean
   * ------------------------------------------
   * Indica si el usuario ha ingresado el codigo correcto (true) o no (false).
   * Cuando es true, el template muestra la PANTALLA 3 (dashboard).
   * Cuando es false Y sistemaBloqueado es false, muestra la PANTALLA 2 (login).
   *
   * LOGICA DE PANTALLAS (en el template):
   *   @if (sistemaBloqueado())       --> Pantalla bloqueada
   *   @else if (!accesoPermitido())  --> Pantalla de login
   *   @else                          --> Dashboard (accesoPermitido es true)
   */
  accesoPermitido = signal(false);

  /**
   * mensajeError - Signal de tipo string
   * --------------------------------------
   * Almacena el mensaje de error a mostrar cuando el usuario falla.
   * Cuando esta vacio (''), no se muestra ningun mensaje en el template.
   * Se evalua con @if (mensajeError()) - un string vacio es "falsy" en JavaScript,
   * por lo que @if lo trata como false y no renderiza el bloque.
   *
   * Se usa con template literals (backticks) para interpolar valores:
   *   `Codigo incorrecto. Intentos restantes: ${this.intentosRestantes()}`
   */
  mensajeError = signal('');

  /**
   * mostrandoAlerta - Signal de tipo boolean
   * ------------------------------------------
   * Controla la VISIBILIDAD TEMPORAL de la alerta de error.
   * Se activa (true) cuando hay un error y se desactiva (false) automaticamente
   * despues de 2 segundos usando setTimeout.
   *
   * PATRON: Estado temporal en la UI
   * Este es un patron muy comun en interfaces de usuario:
   * 1. Ocurre un evento (error de login)
   * 2. Se muestra una notificacion (mostrandoAlerta = true)
   * 3. Despues de un tiempo, desaparece sola (setTimeout -> false)
   * Esto evita que el usuario tenga que cerrar la alerta manualmente.
   */
  mostrandoAlerta = signal(false);

  /**
   * agenteInfo - Signal con un OBJETO como valor
   * -----------------------------------------------
   * Almacena la informacion del agente autenticado.
   * Es un signal cuyo valor es un objeto con multiples propiedades.
   *
   * En el template accedemos a sus propiedades con:
   *   {{ agenteInfo().codigo }}   --> Primero invocamos el signal con ()
   *                                   y luego accedemos a la propiedad con .codigo
   *   {{ agenteInfo().nombre }}   --> Muestra 'James Bond'
   *
   * IMPORTANTE: La sintaxis es agenteInfo().propiedad, NO agenteInfo.propiedad
   * porque agenteInfo es una FUNCION (signal), no un objeto directo.
   */
  agenteInfo = signal({
    codigo: '007',
    nombre: 'James Bond',
    nivel: 'Elite',
    misiones: 156
  });

  /**
   * misionesActivas - Signal con un ARRAY TIPADO como valor
   * ---------------------------------------------------------
   * Signal que contiene un array de objetos tipo MisionSecreta.
   *
   * SINTAXIS: signal<MisionSecreta[]>([...])
   * - El generico <MisionSecreta[]> le dice a TypeScript que el signal
   *   contiene un array de objetos MisionSecreta.
   * - Sin el generico, TypeScript inferiria el tipo automaticamente,
   *   pero ser explicito mejora la legibilidad y documentacion.
   *
   * En el template se itera con @for:
   *   @for (mision of misionesActivas(); track mision.id)
   *   - misionesActivas() --> Invoca el signal para obtener el array
   *   - track mision.id   --> Angular usa el id para rastrear cada elemento
   *                           y optimizar las actualizaciones del DOM
   */
  misionesActivas = signal<MisionSecreta[]>([
    { id: 1, nombre: 'Operacion Trueno', nivel: 'Alto', estado: 'En Progreso' },
    { id: 2, nombre: 'Casino Royale', nivel: 'Critico', estado: 'Pendiente' },
    { id: 3, nombre: 'Quantum', nivel: 'Medio', estado: 'Completada' }
  ]);

  // ===================================================================================
  // COMPUTED SIGNALS - Senales derivadas / calculadas
  // ===================================================================================
  // Un computed() es un signal de SOLO LECTURA que se recalcula automaticamente
  // cuando cambian los signals de los que depende. Angular detecta las dependencias
  // automaticamente (dependency tracking).
  //
  // Analogia: Es como una formula de Excel.
  //   Si la celda A1 tiene "precio" y B1 tiene "cantidad",
  //   una formula C1 = A1 * B1 se actualiza sola cuando cambias A1 o B1.
  //   Eso es exactamente lo que hace computed().
  // ===================================================================================

  /**
   * intentosRestantes - Computed signal que calcula cuantos intentos quedan
   * -----------------------------------------------------------------------
   * FORMULA: MAX_INTENTOS (3) - intentosFallidos()
   *
   * Dependencias detectadas automaticamente:
   *   - this.intentosFallidos  --> Cuando este signal cambia, intentosRestantes
   *                                se recalcula automaticamente.
   *
   * EJEMPLO de recalculo:
   *   intentosFallidos = 0  -->  intentosRestantes = 3 - 0 = 3
   *   intentosFallidos = 1  -->  intentosRestantes = 3 - 1 = 2
   *   intentosFallidos = 2  -->  intentosRestantes = 3 - 2 = 1
   *   intentosFallidos = 3  -->  intentosRestantes = 3 - 3 = 0 (BLOQUEADO!)
   *
   * Se usa en el template para mostrar: "Intentos restantes: {{ intentosRestantes() }}"
   * y para aplicar clase CSS critica cuando queda solo 1 intento.
   */
  intentosRestantes = computed(() => this.MAX_INTENTOS - this.intentosFallidos());

  /**
   * puedeIntentar - Computed signal booleano para controlar el boton de verificar
   * -------------------------------------------------------------------------------
   * Devuelve true SOLO cuando se cumplen TODAS estas condiciones:
   *   1. !this.sistemaBloqueado()           --> El sistema NO esta bloqueado
   *   2. !this.accesoPermitido()            --> El usuario NO ha iniciado sesion aun
   *   3. this.codigoIngresado().length > 0  --> El usuario ha escrito algo en el input
   *
   * Se usa con [disabled]="!puedeIntentar()" en el boton del template.
   * El boton se DESACTIVA cuando puedeIntentar() es false.
   *
   * PREGUNTA DE CLASE: Por que usamos computed en vez de un metodo?
   * RESPUESTA: computed() cachea el resultado y solo se recalcula cuando cambian
   * sus dependencias. Un metodo se ejecutaria en cada ciclo de deteccion de cambios.
   * Con signals y computed, el rendimiento es optimo.
   *
   * DEPENDENCIAS AUTOMATICAS: Angular detecta que este computed depende de
   * sistemaBloqueado, accesoPermitido y codigoIngresado. Si cualquiera de
   * estos 3 signals cambia, puedeIntentar se recalcula.
   */
  puedeIntentar = computed(() =>
    !this.sistemaBloqueado() &&
    !this.accesoPermitido() &&
    this.codigoIngresado().length > 0
  );

  // ===================================================================================
  // METODOS - Logica del componente
  // ===================================================================================

  /**
   * verificarCodigo() - Metodo principal de autenticacion
   * ======================================================
   * Este metodo se ejecuta cuando:
   *   1. El usuario hace clic en el boton "Verificar Identidad" --> (click)="verificarCodigo()"
   *   2. El usuario presiona Enter en el input --> (keyup.enter)="verificarCodigo()"
   *
   * FLUJO LOGICO:
   * 1. Si el sistema esta bloqueado, no hace nada (return temprano / early return)
   * 2. Lee el codigo ingresado del signal
   * 3. Si el codigo es correcto:
   *    - Activa acceso (accesoPermitido = true) --> Muestra el dashboard
   *    - Limpia el mensaje de error
   * 4. Si el codigo es incorrecto:
   *    - Incrementa el contador de intentos fallidos con .update()
   *    - Si alcanzo el maximo de intentos: BLOQUEA el sistema
   *    - Si no: muestra mensaje con intentos restantes (template literal)
   *    - Limpia el input del codigo
   *    - Muestra una alerta temporal
   *
   * CONCEPTOS CLAVE:
   * - Early return: `if (bloqueado) return;` evita ejecutar logica innecesaria
   * - .set() vs .update(): set reemplaza el valor, update lo calcula del anterior
   * - Template literal: `texto ${variable}` permite interpolar valores en strings
   */
  verificarCodigo() {
    // Early return: Si el sistema esta bloqueado, salimos inmediatamente.
    // Este patron evita anidar todo el codigo dentro de un if, haciendolo mas legible.
    if (this.sistemaBloqueado()) return;

    // Leemos el valor actual del signal. Usamos una constante local para
    // no llamar al signal multiples veces (buena practica de rendimiento).
    const codigo = this.codigoIngresado();

    if (codigo === this.CODIGO_CORRECTO) {
      // --- ACCESO CORRECTO ---
      // .set(true) cambia el signal a true, lo que desencadena:
      //   - puedeIntentar se recalcula (ahora sera false porque accesoPermitido es true)
      //   - El template evalua @else if (!accesoPermitido()) como false
      //   - Se muestra el bloque @else (dashboard)
      this.accesoPermitido.set(true);
      this.mensajeError.set('');  // Limpiamos cualquier error previo
    } else {
      // --- ACCESO INCORRECTO ---

      // .update(i => i + 1) incrementa el valor actual del signal.
      // Usamos update (no set) porque necesitamos el valor PREVIO para calcular el nuevo.
      // Equivalente a: this.intentosFallidos.set(this.intentosFallidos() + 1)
      // pero update es mas idiomatico y seguro en operaciones concurrentes.
      this.intentosFallidos.update(i => i + 1);

      if (this.intentosFallidos() >= this.MAX_INTENTOS) {
        // Se alcanzo el maximo de intentos --> BLOQUEAR SISTEMA
        this.sistemaBloqueado.set(true);
        this.mensajeError.set('SISTEMA BLOQUEADO - Protocolo de Seguridad Activado');
      } else {
        // Aun quedan intentos --> Mostrar cuantos quedan
        // Template literal (backticks ``): permite interpolar expresiones JavaScript
        // dentro de un string usando ${expresion}.
        // Aqui interpolamos el valor del computed signal intentosRestantes().
        this.mensajeError.set(
          `Codigo incorrecto. Intentos restantes: ${this.intentosRestantes()}`
        );
      }

      // Limpiamos el input para que el usuario escriba de nuevo
      this.codigoIngresado.set('');

      // Mostramos una alerta temporal (desaparece sola despues de 2 segundos)
      this.mostrarAlertaTemporal();
    }
  }

  /**
   * mostrarAlertaTemporal() - Patron de estado temporal con setTimeout
   * ===================================================================
   * Este metodo implementa un patron muy comun en interfaces de usuario:
   * mostrar un elemento temporalmente y luego ocultarlo automaticamente.
   *
   * FLUJO:
   * 1. Activa la alerta (mostrandoAlerta = true)
   * 2. Programa un temporizador de 2000ms (2 segundos)
   * 3. Cuando pasa el tiempo, desactiva la alerta (mostrandoAlerta = false)
   *
   * setTimeout():
   * - Es una API del navegador (no de Angular)
   * - Ejecuta una funcion despues de N milisegundos
   * - Usamos arrow function () => {...} para mantener el contexto de 'this'
   *   (si usaramos function() {...}, 'this' no apuntaria al componente)
   *
   * En el template, mostrandoAlerta() controla:
   * - [class.mostrar]="mostrandoAlerta()" --> Agrega/quita clase CSS para animar
   * - [class.parpadea]="... && mostrandoAlerta()" --> Efecto visual en los puntos
   *
   * NOTA: Este metodo es 'private' porque solo se llama desde dentro del componente
   * (desde verificarCodigo), nunca desde el template.
   */
  private mostrarAlertaTemporal() {
    this.mostrandoAlerta.set(true);
    setTimeout(() => {
      this.mostrandoAlerta.set(false);
    }, 2000); // 2000 milisegundos = 2 segundos
  }

  /**
   * reiniciarSistema() - Patron de reset: restablece TODOS los signals al estado inicial
   * =====================================================================================
   * Este metodo resetea COMPLETAMENTE el estado del componente, como si la pagina
   * se recargara. Se llama desde el boton "Desbloquear (Solo Admin)" en la pantalla
   * de bloqueo.
   *
   * PATRON IMPORTANTE: "Reset de multiples signals"
   * Cuando un componente tiene muchos signals, es buena practica tener un metodo
   * que los reinicie todos a sus valores iniciales. Esto garantiza un estado limpio
   * y evita bugs donde olvidamos resetear algun signal.
   *
   * CHECKLIST DE RESET (para no olvidar ninguno):
   *   codigoIngresado  --> '' (input vacio)
   *   intentosFallidos --> 0 (sin fallos)
   *   sistemaBloqueado --> false (desbloqueado)
   *   accesoPermitido  --> false (no autenticado, vuelve al login)
   *   mensajeError     --> '' (sin errores)
   *   mostrandoAlerta  --> false (sin alerta visible)
   *
   * NOTA: Los computed signals (intentosRestantes, puedeIntentar) se recalculan
   * AUTOMATICAMENTE cuando reseteamos los signals de los que dependen.
   * No necesitamos resetearlos manualmente.
   */
  reiniciarSistema() {
    this.codigoIngresado.set('');
    this.intentosFallidos.set(0);
    this.sistemaBloqueado.set(false);
    this.accesoPermitido.set(false);
    this.mensajeError.set('');
    this.mostrandoAlerta.set(false);
  }

  /**
   * cerrarSesion() - Reset PARCIAL: solo cierra la sesion sin reiniciar todo
   * ==========================================================================
   * A diferencia de reiniciarSistema() que resetea TODO, cerrarSesion() solo
   * cambia los signals necesarios para volver a la pantalla de login.
   *
   * SOLO reseteamos:
   *   - accesoPermitido --> false (para que el template muestre el login)
   *   - codigoIngresado --> '' (para que el input este vacio)
   *
   * NO reseteamos intentosFallidos, mensajeError, etc. porque queremos
   * mantener el historial de la sesion (en un caso real, esto podria
   * ser util para logging o auditoria).
   *
   * COMPARACION CON reiniciarSistema():
   *   reiniciarSistema() --> Reset TOTAL (6 signals) - Usado por admin
   *   cerrarSesion()     --> Reset PARCIAL (2 signals) - Usado por el usuario
   *
   * Se llama desde el boton "Cerrar Sesion" en el dashboard:
   *   (click)="cerrarSesion()"
   */
  cerrarSesion() {
    this.accesoPermitido.set(false);
    this.codigoIngresado.set('');
  }

  /**
   * ejecutarMision() - Metodo que recibe un parametro tipado con la interface
   * ==========================================================================
   * Recibe un objeto de tipo MisionSecreta como parametro.
   *
   * TIPADO DE PARAMETROS:
   *   mision: MisionSecreta
   *   Esto significa que TypeScript garantiza que el objeto 'mision' tiene
   *   las propiedades: id, nombre, nivel, estado.
   *   Si intentamos pasar un objeto sin estas propiedades, TypeScript da error.
   *
   * USO EN EL TEMPLATE:
   *   @for (mision of misionesActivas(); track mision.id)
   *     <button (click)="ejecutarMision(mision)">
   *
   *   La variable 'mision' del @for se pasa directamente como argumento.
   *   Angular sabe que es de tipo MisionSecreta porque misionesActivas
   *   esta tipado como signal<MisionSecreta[]>.
   *
   * TEMPLATE LITERAL en alert():
   *   `Iniciando mision: ${mision.nombre}` interpola el nombre de la mision
   *   dentro del string del alert. Ejemplo: "Iniciando mision: Casino Royale"
   *
   * NOTA: En una app real, aqui se haria una llamada HTTP al servidor
   * para iniciar la mision, en lugar de solo mostrar un alert().
   */
  ejecutarMision(mision: MisionSecreta) {
    alert(`Iniciando mision: ${mision.nombre}`);
  }
}
