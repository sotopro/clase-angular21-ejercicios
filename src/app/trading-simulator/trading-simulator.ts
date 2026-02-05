/**
 * ============================================================================
 *  EJERCICIO 1: SIMULADOR DE TRADING DE BITCOIN
 * ============================================================================
 *
 *  CONCEPTOS QUE SE ENSENAN EN ESTE EJERCICIO:
 *    - signal()    : Estado reactivo en Angular 21
 *    - computed()  : Valores derivados que se recalculan automaticamente
 *    - Enlace de datos en el template (interpolacion, binding de eventos)
 *    - Manejo de eventos del usuario (click)
 *
 * ----------------------------------------------------------------------------
 *  QUE ES UN SIGNAL (senal)?
 * ----------------------------------------------------------------------------
 *  Un signal es un contenedor reactivo para un valor. Piensen en el como una
 *  "caja inteligente" que:
 *
 *    1. Guarda un valor (como una variable normal).
 *    2. Notifica a Angular AUTOMATICAMENTE cuando ese valor cambia.
 *    3. Angular entonces sabe exactamente QUE parte del template debe
 *       re-renderizar, sin tener que revisar todo el componente.
 *
 *  COMPARACION CON VARIABLES TRADICIONALES:
 *
 *    // Variable tradicional - Angular NO sabe cuando cambia
 *    precio = 25000;
 *    this.precio = 30000;  // Angular no se entera del cambio
 *
 *    // Signal - Angular SE ENTERA automaticamente del cambio
 *    precio = signal(25000);
 *    this.precio.set(30000);  // Angular detecta el cambio y actualiza el DOM
 *
 *  Para LEER el valor de un signal, se usa como funcion: this.precio()
 *  Para ESCRIBIR un nuevo valor, se usa .set(): this.precio.set(30000)
 *  Para ACTUALIZAR basado en el valor anterior, se usa .update():
 *    this.precio.update(valorActual => valorActual + 1000)
 *
 * ----------------------------------------------------------------------------
 *  QUE ES UN COMPUTED (senal computada)?
 * ----------------------------------------------------------------------------
 *  Un computed() es un signal de SOLO LECTURA que se calcula automaticamente
 *  a partir de otros signals. Cuando cualquiera de sus dependencias cambia,
 *  el computed se recalcula automaticamente.
 *
 *  Ejemplo:
 *    precio = signal(100);
 *    cantidad = signal(3);
 *    total = computed(() => this.precio() * this.cantidad());
 *    // Si precio cambia a 200, total se recalcula solo: 200 * 3 = 600
 *
 *  Angular detecta las dependencias automaticamente porque el computed
 *  "llama" a los signals dentro de su funcion (this.precio(), this.cantidad()).
 *  No hay que declarar las dependencias manualmente.
 *
 * ============================================================================
 */

// ---------------------------------------------------------------------------
// IMPORTS: Importamos las herramientas necesarias de Angular
// - Component: Decorador que marca una clase como componente de Angular
// - signal: Funcion para crear senales reactivas (estado mutable)
// - computed: Funcion para crear senales derivadas (solo lectura, auto-calculadas)
// ---------------------------------------------------------------------------
import { Component, signal, computed } from '@angular/core';

// ---------------------------------------------------------------------------
// CommonModule: Proporciona directivas comunes de Angular
// CurrencyPipe: Pipe para formatear numeros como moneda (ej: $25,000)
// DatePipe: Pipe para formatear fechas (ej: 1/15/25, 3:30 PM)
// ---------------------------------------------------------------------------
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';

// ---------------------------------------------------------------------------
// INTERFACE: Definimos la estructura de una transaccion de trading.
// TypeScript usa interfaces para definir la "forma" de un objeto.
// Esto nos da autocompletado y deteccion de errores en tiempo de desarrollo.
//
// 'compra' | 'venta' es un UNION TYPE: el campo "tipo" SOLO puede ser
// uno de esos dos valores literales, nada mas.
// ---------------------------------------------------------------------------
interface Transaccion {
  id: number;
  tipo: 'compra' | 'venta';
  precio: number;
  fecha: Date;
}

// ---------------------------------------------------------------------------
// @Component: Decorador que configura este componente de Angular
// - selector: La etiqueta HTML personalizada para usar este componente
//             Se usa asi en otro template: <app-trading-simulator />
// - standalone: true indica que este componente es independiente, no necesita
//               ser declarado en un NgModule (patron moderno de Angular 21)
// - imports: Los modulos/pipes que este componente necesita usar en su template
// - templateUrl: Ruta al archivo HTML del template
// - styleUrl: Ruta al archivo CSS de estilos
// ---------------------------------------------------------------------------
@Component({
  selector: 'app-trading-simulator',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, DatePipe],
  templateUrl: './trading-simulator.html',
  styleUrl: './trading-simulator.css'
})
export class TradingSimulator {

  // =========================================================================
  // SIGNALS (Estado reactivo del componente)
  // =========================================================================

  // Signal que almacena el precio ACTUAL de Bitcoin en USD.
  // Valor inicial: $25,000. En el template se lee como: precio()
  precio = signal(25000);

  // Signal que guarda el precio ANTERIOR, para poder comparar si subio o bajo.
  // Cada vez que el mercado se actualiza, primero guardamos el precio actual
  // aqui antes de generar el nuevo precio.
  precioAnterior = signal(25000);

  // Signal que almacena el saldo en dolares disponible del usuario.
  // El usuario comienza con $50,000 para invertir.
  saldo = signal(50000);

  // Signal que almacena cuantos Bitcoin posee el usuario.
  // Comienza en 0 porque el usuario aun no ha comprado nada.
  btcPoseidos = signal(0);

  // Signal que almacena el historial de todas las transacciones realizadas.
  // Es un arreglo de objetos Transaccion. Nota el tipado generico signal<Transaccion[]>([])
  // que le dice a TypeScript que este signal contiene un arreglo de Transaccion.
  // El valor inicial es un arreglo vacio [].
  transacciones = signal<Transaccion[]>([]);

  // =========================================================================
  // COMPUTED SIGNALS (Valores derivados - solo lectura, auto-calculados)
  // =========================================================================

  // Computed que determina si el precio actual es una "oportunidad de compra".
  // Se recalcula AUTOMATICAMENTE cada vez que this.precio() cambia.
  // Devuelve true si el precio es menor a $24,000, false en caso contrario.
  // En el template se usa para mostrar/ocultar una alerta de oportunidad.
  esOportunidad = computed(() => this.precio() < 24000);

  // Computed que determina el color para mostrar el precio en el template.
  // DEPENDENCIAS: this.precio() y this.precioAnterior()
  // Se recalcula cada vez que CUALQUIERA de estas dos senales cambie.
  //   - Verde ('green') = el precio subio (bueno para el vendedor)
  //   - Rojo ('red')    = el precio bajo (bueno para el comprador)
  //   - Gris ('gray')   = el precio no cambio
  cambioColor = computed(() => {
    if (this.precio() > this.precioAnterior()) return 'green';
    if (this.precio() < this.precioAnterior()) return 'red';
    return 'gray';
  });

  // Computed que indica si el usuario tiene suficiente saldo para comprar 1 BTC.
  // DEPENDENCIAS: this.saldo() y this.precio()
  // Devuelve true/false. Se usa en el template para deshabilitar el boton de compra.
  puedeComprar = computed(() => this.saldo() >= this.precio());

  // Computed que calcula el valor total en USD de los Bitcoin que posee el usuario.
  // DEPENDENCIAS: this.btcPoseidos() y this.precio()
  // Ejemplo: si tiene 2 BTC y el precio es $25,000 => valorCartera = $50,000
  valorCartera = computed(() => this.btcPoseidos() * this.precio());

  // Computed que calcula el patrimonio total del usuario (dinero + valor de BTC).
  // DEPENDENCIAS: this.saldo() y this.valorCartera()
  // Nota: valorCartera() es otro computed. Los computed pueden depender de otros computed.
  // Angular resuelve toda la cadena de dependencias automaticamente.
  patrimonioTotal = computed(() => this.saldo() + this.valorCartera());

  // =========================================================================
  // METODOS (Acciones que el usuario puede ejecutar)
  // =========================================================================

  /**
   * actualizarMercado(): Simula un cambio de precio en el mercado.
   *
   * Pasos:
   * 1. Guarda el precio actual como "precio anterior" usando .set()
   *    .set() REEMPLAZA el valor completo del signal.
   * 2. Genera un precio aleatorio entre $20,000 y $30,000
   *    Math.random() genera un numero entre 0 y 1
   *    Multiplicamos por el rango (30000-20000 = 10000) y sumamos el minimo (20000)
   *    Math.floor() redondea hacia abajo para obtener un numero entero
   * 3. Establece el nuevo precio con .set()
   *
   * Al cambiar precio y precioAnterior, todos los computed que dependen de ellos
   * (cambioColor, esOportunidad, puedeComprar, valorCartera, patrimonioTotal)
   * se recalculan AUTOMATICAMENTE. No hay que hacer nada mas.
   */
  actualizarMercado() {
    this.precioAnterior.set(this.precio());
    const nuevoPrecio = Math.floor(Math.random() * (30000 - 20000) + 20000);
    this.precio.set(nuevoPrecio);
  }

  /**
   * comprar(): El usuario compra 1 Bitcoin al precio actual.
   *
   * 1. Primero verifica que el saldo sea suficiente (validacion de negocio).
   * 2. Resta el precio del saldo usando .update()
   *
   *    .update() vs .set():
   *    - .set(valor)  : Reemplaza el valor por uno completamente nuevo.
   *    - .update(fn)  : Recibe una funcion que toma el valor ACTUAL como
   *                     parametro y retorna el NUEVO valor.
   *                     Es ideal cuando el nuevo valor depende del anterior.
   *
   *    this.saldo.update(s => s - this.precio())
   *    Aqui "s" es el saldo actual. Retornamos s menos el precio = nuevo saldo.
   *
   * 3. Incrementa btcPoseidos en 1 con .update(b => b + 1)
   * 4. Registra la transaccion en el historial.
   */
  comprar() {
    if (this.saldo() >= this.precio()) {
      this.saldo.update(s => s - this.precio());
      this.btcPoseidos.update(b => b + 1);
      this.registrarTransaccion('compra');
    }
  }

  /**
   * vender(): El usuario vende 1 Bitcoin al precio actual.
   *
   * Misma logica que comprar() pero inversa:
   * 1. Verifica que el usuario tenga al menos 1 BTC para vender.
   * 2. Suma el precio al saldo (recibe el dinero de la venta).
   * 3. Resta 1 de btcPoseidos.
   * 4. Registra la transaccion como 'venta'.
   */
  vender() {
    if (this.btcPoseidos() > 0) {
      this.saldo.update(s => s + this.precio());
      this.btcPoseidos.update(b => b - 1);
      this.registrarTransaccion('venta');
    }
  }

  /**
   * registrarTransaccion(): Agrega una nueva transaccion al historial.
   *
   * Este metodo es PRIVATE (privado): solo se puede llamar desde dentro
   * de esta clase, no desde el template ni desde otros componentes.
   *
   * PATRON DE ACTUALIZACION INMUTABLE con spread operator (...):
   *
   *   this.transacciones.update(t => [nuevaTransaccion, ...t])
   *
   *   Desglose:
   *   - "t" es el arreglo actual de transacciones
   *   - "...t" usa el spread operator para "esparcir" todos los elementos
   *     del arreglo actual en un NUEVO arreglo
   *   - [nuevaTransaccion, ...t] crea un NUEVO arreglo con la nueva
   *     transaccion AL INICIO, seguida de todas las transacciones anteriores
   *
   *   Por que un NUEVO arreglo y no t.push()?
   *   Porque los signals necesitan detectar que el valor CAMBIO.
   *   Si usaramos t.push(), el arreglo seria el mismo objeto en memoria
   *   y Angular podria no detectar el cambio. Al crear un nuevo arreglo,
   *   Angular sabe con certeza que el valor es diferente.
   *
   *   Esto se llama "actualizacion inmutable" y es un patron muy importante
   *   en programacion reactiva.
   *
   * id: Date.now() genera un numero unico basado en la marca de tiempo actual
   *     (milisegundos desde el 1 de enero de 1970). Es una forma sencilla de
   *     generar identificadores unicos.
   */
  private registrarTransaccion(tipo: 'compra' | 'venta') {
    const nuevaTransaccion: Transaccion = {
      id: Date.now(),
      tipo,
      precio: this.precio(),
      fecha: new Date()
    };
    this.transacciones.update(t => [nuevaTransaccion, ...t]);
  }

  /**
   * resetear(): Restaura todos los signals a sus valores iniciales.
   *
   * Usa .set() en cada signal para volver al estado original.
   * Esto permite al usuario "empezar de nuevo" la simulacion.
   * Todos los computed se recalculan automaticamente al cambiar estos valores.
   */
  resetear() {
    this.saldo.set(50000);
    this.btcPoseidos.set(0);
    this.precio.set(25000);
    this.precioAnterior.set(25000);
    this.transacciones.set([]);
  }
}
