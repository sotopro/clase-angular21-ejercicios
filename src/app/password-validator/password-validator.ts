/**
 * =============================================================================
 *  EJERCICIO 3: VALIDADOR DE FORTALEZA DE CONTRASENAS
 * =============================================================================
 *
 *  CONCEPTOS QUE SE ENSENAN EN ESTE EJERCICIO:
 *  --------------------------------------------
 *  1. signal + computed en CADENA (cascading reactivity)
 *  2. FormsModule + ngModel para two-way binding (enlace bidireccional)
 *  3. Validacion con expresiones regulares (regex)
 *
 *  CADENA DE REACTIVIDAD (computed chain):
 *  ========================================
 *  Este ejercicio demuestra el poder REAL de los signals: la reactividad
 *  en cascada. Cuando el usuario escribe en el input, TODA la cadena se
 *  recalcula AUTOMATICAMENTE sin que tengamos que hacer nada:
 *
 *    password (signal)            <-- El usuario escribe aqui
 *        |
 *        v
 *    criterios (computed)         <-- Se recalcula: evalua cada regla de seguridad
 *        |
 *        v
 *    fuerza (computed)            <-- Se recalcula: suma los puntos de criterios cumplidos
 *        |
 *        v
 *    nivelSeguridad (computed)    <-- Se recalcula: determina el nivel (Debil, Medio, Fuerte...)
 *        |
 *        v
 *    tiempoHackeo (computed)      <-- Se recalcula: estima el tiempo para descifrarla
 *
 *  Cada computed SOLO se recalcula si las senales de las que depende
 *  realmente cambiaron. Angular detecta las dependencias automaticamente.
 *  Esto es MUCHO mas eficiente que recalcular todo en cada keystroke.
 *
 *  IMPORTANTE SOBRE FormsModule Y ngModel:
 *  =========================================
 *  Para usar [(ngModel)] en el template, DEBEMOS importar FormsModule
 *  en el array "imports" del componente. Sin FormsModule, Angular no
 *  reconoce la directiva ngModel y lanza un error.
 *
 *  [(ngModel)]="password" es "banana in a box" syntax:
 *    - [ngModel]  = property binding (caja) -> del componente al template
 *    - (ngModelChange) = event binding (banana) -> del template al componente
 *    - Juntos [(ngModel)] = two-way binding -> sincronizacion bidireccional
 *
 *  Cuando se usa con un SIGNAL, ngModel llama automaticamente a
 *  password.set(nuevoValor) cada vez que el usuario escribe.
 * =============================================================================
 */

// =====================================================================
// IMPORTACIONES
// =====================================================================
// signal: crea una senal reactiva (estado mutable que Angular rastrea)
// computed: crea un valor DERIVADO que se recalcula automaticamente
//           cuando cambia cualquier signal del que depende
import { Component, signal, computed } from '@angular/core';

// CommonModule: directivas comunes de Angular (NgIf, NgFor, etc.)
// Nota: con el nuevo control flow (@if, @for) ya no es estrictamente necesario,
// pero lo importamos por buena practica y compatibilidad
import { CommonModule } from '@angular/common';

// FormsModule: OBLIGATORIO para usar [(ngModel)] en el template.
// Sin este import, Angular no reconoce la directiva ngModel.
import { FormsModule } from '@angular/forms';

// =====================================================================
// INTERFAZ: Define la estructura de un criterio de validacion
// =====================================================================
// Usamos TypeScript para definir la "forma" de cada criterio.
// Esto nos da autocompletado y validacion en tiempo de desarrollo.
interface Criterio {
  cumplido: boolean;  // true si la contrasena cumple este criterio
  mensaje: string;    // texto descriptivo que se muestra al usuario
  puntos: number;     // puntos que suma si se cumple (para calcular fuerza)
}

// =====================================================================
// COMPONENTE: PasswordValidator
// =====================================================================
@Component({
  selector: 'app-password-validator',
  standalone: true,
  // IMPORTANTE: FormsModule esta aqui para habilitar [(ngModel)] en el template
  imports: [CommonModule, FormsModule],
  templateUrl: './password-validator.html',
  styleUrl: './password-validator.css'
})
export class PasswordValidator {

  // ===================================================================
  // SIGNALS (Estado del componente)
  // ===================================================================

  // Signal principal: almacena la contrasena que el usuario escribe.
  // En el template, [(ngModel)]="password" conecta el input con este signal.
  // Cada vez que el usuario escribe un caracter, Angular llama a
  // password.set(nuevoValor) automaticamente gracias al two-way binding.
  // Esto DISPARA toda la cadena de computed signals que dependen de password().
  password = signal('');

  // Signal para controlar si la contrasena se muestra como texto plano
  // o como puntos ocultos. Se usa en el template con:
  //   [type]="mostrarPassword() ? 'text' : 'password'"
  mostrarPassword = signal(false);

  // ===================================================================
  // COMPUTED #1 DE LA CADENA: criterios
  // ===================================================================
  // Este computed retorna un ARRAY DE OBJETOS donde cada objeto
  // representa una regla de seguridad. Cada vez que password() cambia,
  // este computed se recalcula y evalua TODAS las reglas de nuevo.
  //
  // Tipo de retorno explicito: Criterio[] (array de objetos Criterio)
  //
  // EXPRESIONES REGULARES (regex) usadas:
  //   /[a-z]/       -> al menos una letra minuscula
  //   /[A-Z]/       -> al menos una letra mayuscula
  //   /\d/          -> al menos un digito (0-9)
  //   /[!@#$%^&*(),.?":{}|<>]/ -> al menos un simbolo especial
  //   /(.)\1{2,}/   -> caracter repetido 3+ veces seguidas (. captura
  //                    cualquier caracter, \1 es backreference al grupo
  //                    capturado, {2,} significa "2 o mas repeticiones")
  criterios = computed((): Criterio[] => {
    // Leemos el valor actual del signal password.
    // Al llamar this.password(), Angular REGISTRA esta dependencia.
    // Asi sabe que debe recalcular criterios cuando password cambie.
    const pass = this.password();
    return [
      { cumplido: pass.length >= 8, mensaje: 'Al menos 8 caracteres', puntos: 20 },
      { cumplido: pass.length >= 12, mensaje: 'Mas de 12 caracteres (recomendado)', puntos: 10 },
      { cumplido: /[a-z]/.test(pass), mensaje: 'Contiene minusculas', puntos: 10 },
      { cumplido: /[A-Z]/.test(pass), mensaje: 'Contiene mayusculas', puntos: 15 },
      { cumplido: /\d/.test(pass), mensaje: 'Contiene numeros', puntos: 15 },
      { cumplido: /[!@#$%^&*(),.?":{}|<>]/.test(pass), mensaje: 'Contiene simbolos especiales', puntos: 20 },
      // El ! al inicio NIEGA el resultado: "cumplido" es true si NO hay repeticiones
      { cumplido: !/(.)\1{2,}/.test(pass), mensaje: 'Sin caracteres repetidos', puntos: 10 }
    ];
  });

  // ===================================================================
  // COMPUTED #2 DE LA CADENA: fuerza
  // ===================================================================
  // Depende de criterios(). Cuando criterios se recalcula, fuerza
  // tambien se recalcula automaticamente.
  //
  // COMO FUNCIONA:
  //  1. this.criterios()         -> obtiene el array de criterios
  //  2. .filter(c => c.cumplido) -> se queda solo con los cumplidos
  //  3. .reduce((acc, c) => acc + c.puntos, 0)
  //       -> suma todos los puntos, empezando desde 0 (acumulador)
  //       -> acc es el acumulador (empieza en 0)
  //       -> c.puntos es lo que se suma en cada iteracion
  //
  // El resultado es un numero entre 0 y 100 que representa el porcentaje
  // de fortaleza de la contrasena.
  fuerza = computed(() => {
    return this.criterios().filter(c => c.cumplido).reduce((acc, c) => acc + c.puntos, 0);
  });

  // ===================================================================
  // COMPUTED #3 DE LA CADENA: nivelSeguridad
  // ===================================================================
  // Depende de fuerza(). Traduce el puntaje numerico a un nivel
  // legible y un color para la interfaz.
  //
  // Retorna un objeto con { nivel: string, color: string }
  // El color se usa en el template para pintar la barra de progreso
  // y el texto del nivel.
  nivelSeguridad = computed(() => {
    const fuerza = this.fuerza();
    if (fuerza < 40) return { nivel: 'Muy debil', color: '#ff0000' };  // Rojo
    if (fuerza < 60) return { nivel: 'Debil', color: '#ff6b00' };      // Naranja
    if (fuerza < 80) return { nivel: 'Medio', color: '#ffd700' };      // Amarillo
    if (fuerza < 95) return { nivel: 'Fuerte', color: '#7ed321' };     // Verde claro
    return { nivel: 'Muy fuerte', color: '#00d084' };                   // Verde brillante
  });

  // ===================================================================
  // COMPUTED #4 DE LA CADENA: tiempoHackeo
  // ===================================================================
  // Depende TANTO de password() (para la longitud) como de fuerza()
  // (para el puntaje). Esto demuestra que un computed puede depender
  // de MULTIPLES signals/computeds simultaneamente.
  //
  // LA CADENA COMPLETA:
  //   password cambia
  //     -> criterios se recalcula
  //       -> fuerza se recalcula
  //         -> nivelSeguridad se recalcula
  //         -> tiempoHackeo se recalcula (usa password Y fuerza)
  //
  // TODO esto pasa AUTOMATICAMENTE. No hay que suscribirse a nada,
  // no hay que llamar a ningun metodo de actualizacion. Los signals
  // y computed manejan toda la propagacion de cambios.
  tiempoHackeo = computed(() => {
    const pass = this.password();
    const longitud = pass.length;
    if (longitud === 0) return 'N/A';
    if (longitud < 6) return '< 1 segundo';
    if (longitud < 8) return '~ 1 hora';
    if (longitud < 10) return '~ 1 semana';
    if (longitud < 12 && this.fuerza() < 70) return '~ 1 mes';
    if (this.fuerza() >= 95) return '> 10,000 anos';
    if (this.fuerza() >= 80) return '~ 100 anos';
    return '~ 1 ano';
  });

  // Computed simple: retorna true si la contrasena se considera segura (80%+)
  esSegura = computed(() => this.fuerza() >= 80);

  // ===================================================================
  // COMPUTED HELPERS PARA EL TEMPLATE (seccion de recomendaciones)
  // ===================================================================
  //
  //  POR QUE EXISTEN ESTOS 4 COMPUTED?
  //  ==================================
  //  PROBLEMA CRITICO con el template parser de Angular:
  //
  //  Angular usa { } como delimitadores de bloques en su nuevo control
  //  flow syntax (@if, @for, @switch). Cuando escribimos una expresion
  //  con regex DENTRO de un bloque @if, el parser de Angular se confunde
  //  si la regex contiene llaves { }.
  //
  //  Por ejemplo, esto ROMPE el template:
  //
  //    @if (!/[!@#$%^&*(),.?":{}|<>]/.test(password())) {
  //                                   ^^
  //                                   Angular interpreta estas llaves
  //                                   como fin/inicio de bloque, NO como
  //                                   parte de la regex. Esto causa un
  //                                   ERROR DE COMPILACION del template.
  //
  //  SOLUCION: Mover la logica con regex a computed signals en el archivo
  //  TypeScript. En el .ts, las llaves dentro de strings/regex NO causan
  //  conflicto. Luego en el template simplemente llamamos al computed:
  //
  //    @if (faltaSimbolos()) {   // <-- Esto funciona perfectamente
  //
  //  Este patron (extraer logica del template al .ts) es una BUENA
  //  PRACTICA en general: mantiene los templates limpios y la logica
  //  testeable en TypeScript.
  // ===================================================================

  // Verifica si la contrasena tiene menos de 12 caracteres
  faltaLongitud = computed(() => this.password().length < 12);

  // Verifica si NO hay mayusculas (la regex /[A-Z]/ busca mayusculas,
  // el ! lo niega: true = NO tiene mayusculas = falta agregarlas)
  faltaMayusculas = computed(() => !/[A-Z]/.test(this.password()));

  // Verifica si NO hay simbolos especiales
  // NOTA: Esta regex contiene { } que romperian el template de Angular
  // si se usara directamente en un bloque @if. Por eso DEBE estar aqui.
  faltaSimbolos = computed(() => !/[!@#$%^&*(),.?":{}|<>]/.test(this.password()));

  // Verifica si HAY caracteres repetidos 3+ veces seguidas
  // (.)\1{2,} -> El {2,} tambien contiene llaves que romperian el template.
  tieneRepetidos = computed(() => /(.)\1{2,}/.test(this.password()));

  // ===================================================================
  // METODOS (Acciones del usuario)
  // ===================================================================

  // Alterna la visibilidad de la contrasena.
  // signal.update() recibe una funcion que transforma el valor actual.
  // Es la forma idiomatica de invertir un booleano en un signal.
  //   v => !v  significa "toma el valor actual y retorna su opuesto"
  toggleMostrarPassword() {
    this.mostrarPassword.update(v => !v);
  }

  // Genera una contrasena aleatoria de 16 caracteres.
  // Usa signal.set() para REEMPLAZAR el valor del signal directamente.
  // Al hacer password.set(passwordGenerada), toda la cadena de computed
  // se recalcula automaticamente:
  //   password -> criterios -> fuerza -> nivelSeguridad -> tiempoHackeo
  generarPasswordSegura() {
    const caracteres = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()';
    let passwordGenerada = '';
    for (let i = 0; i < 16; i++) {
      const randomIndex = Math.floor(Math.random() * caracteres.length);
      passwordGenerada += caracteres[randomIndex];
    }
    // .set() reemplaza el valor completo del signal.
    // Diferencia con .update(): .set() recibe el nuevo valor directamente,
    // .update() recibe una funcion que transforma el valor anterior.
    this.password.set(passwordGenerada);
  }

  // Limpia la contrasena. Al hacer .set(''), la cadena de computed
  // se recalcula y la interfaz vuelve a su estado inicial.
  limpiar() {
    this.password.set('');
  }
}
