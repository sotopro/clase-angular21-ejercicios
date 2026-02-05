/**
 * =============================================================================
 * EJERCICIO 5: CONSTRUCTOR DE PERSONAJES RPG
 * =============================================================================
 *
 * OBJETIVO DEL EJERCICIO:
 * Construir un sistema interactivo para crear personajes de un juego RPG,
 * donde el alumno aprende a manejar signals con arrays de objetos complejos,
 * cadenas de computed signals para estadisticas derivadas, y actualizaciones
 * inmutables usando .map() + spread operator.
 *
 * CONCEPTOS QUE SE ENSENAN EN ESTE EJERCICIO:
 *
 * 1. SIGNAL DE ARRAY CON OBJETOS COMPLEJOS (signal<Atributo[]>):
 *    - A diferencia de ejercicios anteriores donde el signal guardaba un string
 *      o number, aqui guardamos un ARRAY de objetos con interfaz tipada.
 *    - Cada objeto tiene multiples propiedades (nombre, valor, min, max, etc.).
 *
 * 2. CADENA DE COMPUTED SIGNALS (computed chain):
 *    - puntosUsados -> puntosDisponibles -> estadoCompleto
 *    - Un computed depende de otro computed, formando una CADENA.
 *    - Angular recalcula automaticamente toda la cadena cuando el signal base cambia.
 *
 * 3. ACTUALIZACIONES INMUTABLES con .update() + .map() + spread:
 *    - NUNCA modificamos el array original directamente (push, splice, etc.).
 *    - Usamos .update() para obtener el valor actual del signal.
 *    - Dentro usamos .map() para crear un NUEVO array.
 *    - Usamos spread ({ ...objeto }) para crear COPIAS de los objetos.
 *    - Solo el objeto que queremos cambiar recibe un nuevo valor.
 *
 * 4. CONSTANTES READONLY:
 *    - PUNTOS_TOTALES, VALOR_MINIMO, VALOR_MAXIMO como propiedades readonly.
 *    - Previenen cambios accidentales y se usan tanto en la clase como en el template.
 *
 * 5. METODOS DE VALIDACION (puedeSubir / puedeBajar):
 *    - Retornan boolean combinando multiples condiciones.
 *    - Se usan en el template para habilitar/deshabilitar botones con [disabled].
 *
 * 6. PRESETS / BUILDS:
 *    - aplicarBuild() redistribuye todos los puntos segun un patron predefinido.
 *    - Demuestra el uso de switch/case dentro de signal.update().
 *    - Tambien muestra como actualizar OTRO signal (clasePersonaje) dentro del update.
 *
 * 7. DISTRIBUCION ALEATORIA:
 *    - Algoritmo que primero asigna el minimo a todos, luego distribuye el sobrante.
 *    - Demuestra logica imperativa combinada con actualizaciones inmutables.
 *
 * NOTA IMPORTANTE PARA EL PROFESOR:
 * Este ejercicio NO usa FormsModule ni ngModel. Toda la interaccion es mediante
 * botones con (click) y la UI se actualiza reactivamente a traves de signals.
 * Es un ejercicio puramente de signals + computed + template bindings.
 * =============================================================================
 */

// ===== IMPORTS =====
// 'Component': Decorador que convierte una clase en un componente Angular.
// 'signal': Funcion para crear estado reactivo. Aqui la usamos para el array
//           de atributos y la clase del personaje. Cuando el signal cambia,
//           Angular re-renderiza automaticamente las partes del template que lo leen.
// 'computed': Funcion para crear valores DERIVADOS que se recalculan automaticamente
//             cuando los signals de los que dependen cambian. Es como una formula
//             de Excel: si cambias la celda A1, las formulas que dependen de A1
//             se actualizan solas.
import { Component, signal, computed } from '@angular/core';

// 'CommonModule': Proporciona directivas comunes de Angular como NgClass, NgStyle, etc.
// NOTA: En Angular 21 con componentes standalone, podriamos no necesitarlo si solo
// usamos la nueva sintaxis de control de flujo (@if, @for), pero lo incluimos
// por si el template usa alguna directiva clasica como [ngClass] o [ngStyle].
import { CommonModule } from '@angular/common';

// ===== INTERFAZ ATRIBUTO =====
// Definimos la FORMA (shape) de cada atributo del personaje.
// TypeScript usa interfaces para definir contratos de datos.
// Esto nos da autocompletado, verificacion de tipos en compilacion,
// y documenta la estructura de datos para otros desarrolladores.
//
// PARA EL PROFESOR: Preguntar a los alumnos por que no usamos una clase (class)
// en lugar de interface. Respuesta: las interfaces desaparecen en compilacion
// (son solo para TypeScript), mientras que las clases generan codigo JavaScript.
// Para simples "formas de datos" sin metodos, interface es la mejor opcion.
interface Atributo {
  nombre: string;       // Nombre del atributo: 'Fuerza', 'Magia', 'Agilidad'
  valor: number;        // Valor actual del atributo (entre min y max)
  min: number;          // Valor minimo permitido (normalmente 1)
  max: number;          // Valor maximo permitido (normalmente 15)
  icono: string;        // Emoji que representa visualmente el atributo
  descripcion: string;  // Texto explicativo que se muestra al usuario
  color: string;        // Color hexadecimal para la barra visual del atributo
}

// ===== DECORADOR @Component =====
// El decorador @Component transforma esta clase TypeScript en un componente Angular.
// Sin este decorador, seria solo una clase normal sin ninguna funcionalidad Angular.
@Component({
  // 'selector': Nombre de la etiqueta HTML custom para usar este componente.
  // En otro template se usaria como: <app-rpg-constructor></app-rpg-constructor>
  selector: 'app-rpg-constructor',

  // 'standalone: true': Componente independiente, NO necesita un NgModule.
  // Esta es la forma MODERNA de crear componentes en Angular (desde v14+).
  // Los componentes standalone declaran sus propias dependencias en 'imports'.
  standalone: true,

  // 'imports': Modulos/componentes que este componente necesita.
  // NOTA IMPORTANTE: NO importamos FormsModule aqui. Este ejercicio NO usa ngModel
  // ni formularios. Toda la interaccion es a traves de botones (click) y la UI
  // se actualiza reactivamente mediante signals y computed signals.
  // Solo necesitamos CommonModule para directivas basicas.
  imports: [CommonModule],

  // 'templateUrl': Ruta al archivo HTML del template (separado del TS).
  // Alternativa: 'template' permite escribir el HTML inline en este archivo.
  templateUrl: './rpg-constructor.html',

  // 'styleUrl': Ruta al archivo CSS de estilos del componente.
  // Los estilos estan ENCAPSULADOS: solo afectan a este componente (View Encapsulation).
  styleUrl: './rpg-constructor.css'
})
export class RpgConstructor {

  // ==========================================================================
  // CONSTANTES READONLY
  // ==========================================================================
  // Usamos 'readonly' para crear constantes a nivel de clase.
  // 'readonly' impide que el valor sea reasignado despues de la inicializacion.
  //
  // VENTAJAS DE READONLY:
  // 1. Si alguien intenta hacer this.PUNTOS_TOTALES = 30, TypeScript da error.
  // 2. Documenta la INTENCION: estos valores son fijos, no cambian.
  // 3. Se pueden acceder desde el template (a diferencia de 'const' fuera de la clase).
  //
  // PARA EL PROFESOR: Explicar la diferencia entre:
  //   - 'const' (fuera de la clase): no se puede acceder desde el template
  //   - 'readonly' (propiedad de clase): SI se puede acceder desde el template
  //   - 'as const': para hacer inmutables arrays/objetos literales
  //
  // PUNTOS_TOTALES = 20: Cada personaje tiene exactamente 20 puntos para distribuir.
  // La suma de todos los atributos siempre debe ser <= 20.
  readonly PUNTOS_TOTALES = 20;

  // VALOR_MINIMO = 1: Ningun atributo puede bajar de 1.
  // Esto evita tener un personaje con 0 en algun atributo (seria invalido en un RPG).
  readonly VALOR_MINIMO = 1;

  // VALOR_MAXIMO = 15: Ningun atributo puede pasar de 15.
  // Esto evita que el jugador ponga TODO en un solo atributo.
  readonly VALOR_MAXIMO = 15;

  // ==========================================================================
  // SIGNAL DE ARRAY CON OBJETOS COMPLEJOS: atributos
  // ==========================================================================
  // Este es el signal PRINCIPAL del componente. Guarda un array de objetos Atributo.
  //
  // TIPADO EXPLICITO: signal<Atributo[]>([...])
  //   - Le decimos a TypeScript que este signal contiene un ARRAY de objetos Atributo.
  //   - Esto nos da autocompletado al acceder a las propiedades de cada objeto.
  //   - Si intentamos agregar un objeto sin 'nombre' o con tipo incorrecto, TypeScript da error.
  //
  // DIFERENCIA CON EJERCICIOS ANTERIORES:
  //   - Ej. 1-3: signal('texto') o signal(0) -> tipos primitivos
  //   - Ej. 5 (este): signal<Atributo[]>([...]) -> array de objetos complejos
  //
  // PARA EL PROFESOR: Enfatizar que el signal guarda la REFERENCIA al array.
  // Para que Angular detecte cambios, necesitamos crear un NUEVO array (inmutabilidad).
  // Por eso usamos .update() + .map() en vez de modificar el array directamente.
  //
  // Valores iniciales: Cada atributo empieza en 5 (5 + 5 + 5 = 15 de 20 puntos usados).
  // Esto deja 5 puntos disponibles para que el jugador distribuya.
  atributos = signal<Atributo[]>([
    { nombre: 'Fuerza', valor: 5, min: 1, max: 15, icono: '💪', descripcion: 'Determina el dano fisico y la capacidad de cargar peso', color: '#ff4444' },
    { nombre: 'Magia', valor: 5, min: 1, max: 15, icono: '🔮', descripcion: 'Aumenta el poder de los hechizos y la regeneracion de mana', color: '#4444ff' },
    { nombre: 'Agilidad', valor: 5, min: 1, max: 15, icono: '⚡', descripcion: 'Mejora la velocidad de ataque y la probabilidad de esquivar', color: '#44ff44' }
  ]);

  // ==========================================================================
  // SIGNAL SIMPLE: clasePersonaje
  // ==========================================================================
  // Este signal guarda el nombre de la clase del personaje como string.
  // Se actualiza cuando el usuario aplica un "build" predefinido (guerrero, mago, ladron).
  // Se usa en confirmarPersonaje() para mostrar la clase en el alert final.
  //
  // NOTA: A diferencia de 'atributos', este es un signal simple con un string.
  // No necesita tipado explicito porque TypeScript infiere el tipo de 'Guerrero'.
  clasePersonaje = signal('Guerrero');

  // ==========================================================================
  // CADENA DE COMPUTED SIGNALS (Computed Chain)
  // ==========================================================================
  // Los siguientes 3 computed forman una CADENA DE DEPENDENCIAS:
  //
  //   atributos (signal)
  //       |
  //       v
  //   puntosUsados (computed) -- suma todos los valores del array
  //       |
  //       v
  //   puntosDisponibles (computed) -- PUNTOS_TOTALES - puntosUsados
  //       |
  //       v
  //   estadoCompleto (computed) -- true si puntosDisponibles === 0
  //
  // PARA EL PROFESOR: Dibujar este diagrama en la pizarra.
  // Cuando el alumno hace click en "+" para subir Fuerza:
  //   1. atributos signal cambia (nuevo array con Fuerza + 1)
  //   2. puntosUsados se recalcula (suma ahora es mayor)
  //   3. puntosDisponibles se recalcula (quedan menos puntos)
  //   4. estadoCompleto se recalcula (quizas ahora es true)
  //   5. Angular actualiza SOLO las partes del template que leen estos valores
  //
  // Todo esto pasa AUTOMATICAMENTE. No hay que llamar a ningun metodo de "refrescar".

  // COMPUTED 1: puntosUsados
  // Usa .reduce() para SUMAR los valores de todos los atributos.
  // .reduce() recorre el array acumulando un total:
  //   - 'total' empieza en 0 (segundo argumento de reduce)
  //   - En cada iteracion, suma attr.valor al total
  //   - Retorna el total final
  //
  // Ejemplo: si Fuerza=5, Magia=5, Agilidad=5 -> reduce retorna 15
  puntosUsados = computed(() => {
    return this.atributos().reduce((total, attr) => total + attr.valor, 0);
  });

  // COMPUTED 2: puntosDisponibles
  // Computed DERIVADO de otro computed (puntosUsados).
  // Esto demuestra que los computed pueden depender de OTROS computed, no solo de signals.
  // Angular rastrea toda la cadena de dependencias automaticamente.
  //
  // Ejemplo: PUNTOS_TOTALES(20) - puntosUsados(15) = 5 puntos disponibles
  puntosDisponibles = computed(() => {
    return this.PUNTOS_TOTALES - this.puntosUsados();
  });

  // COMPUTED 3: estadoCompleto
  // Booleano derivado de puntosDisponibles.
  // Es true cuando el jugador ha gastado TODOS sus puntos (0 disponibles).
  // Se usa en el template con [class.completo]="estadoCompleto()" para
  // aplicar una clase CSS que cambia el color del panel de puntos.
  //
  // NOTA: Usamos la forma corta del arrow function (sin llaves ni return).
  // Es equivalente a: computed(() => { return this.puntosDisponibles() === 0; })
  estadoCompleto = computed(() => this.puntosDisponibles() === 0);

  // ==========================================================================
  // COMPUTED SIGNALS DE ESTADISTICAS DERIVADAS
  // ==========================================================================
  // Estas son estadisticas del personaje que dependen de atributos especificos.
  // Cada una accede a un INDICE ESPECIFICO del array: atributos()[0], [1], [2].
  //
  // PARA EL PROFESOR: Explicar que acceder por indice funciona aqui porque
  // sabemos exactamente la estructura del array (siempre 3 elementos en orden fijo).
  // En aplicaciones mas grandes, seria mejor buscar por nombre:
  //   atributos().find(a => a.nombre === 'Fuerza')
  // Pero por simplicidad en este ejercicio, usamos indices directos.

  // vidaTotal: Depende de Fuerza (indice 0).
  // Formula: 100 HP base + (Fuerza * 10)
  // Ejemplo: Fuerza=5 -> 100 + 50 = 150 HP
  // Ejemplo: Fuerza=12 -> 100 + 120 = 220 HP
  vidaTotal = computed(() => 100 + (this.atributos()[0].valor * 10));

  // manaTotal: Depende de Magia (indice 1).
  // Formula: 50 MP base + (Magia * 15)
  // El multiplicador de Magia es mayor (15 vs 10) porque el mana sube mas rapido.
  // Ejemplo: Magia=5 -> 50 + 75 = 125 MP
  manaTotal = computed(() => 50 + (this.atributos()[1].valor * 15));

  // velocidad: Depende de Agilidad (indice 2).
  // Formula: 10 base + (Agilidad * 2.5), redondeado hacia abajo.
  // Usamos Math.floor() porque la velocidad debe ser un numero entero.
  // Math.floor() redondea HACIA ABAJO: Math.floor(22.5) = 22
  // Ejemplo: Agilidad=5 -> Math.floor(10 + 12.5) = Math.floor(22.5) = 22
  velocidad = computed(() => Math.floor(10 + (this.atributos()[2].valor * 2.5)));

  // poderCombate: Depende de TODOS los atributos.
  // Usa .reduce() igual que puntosUsados, pero multiplicando cada valor por 10.
  // Es una "puntuacion global" del personaje.
  // Ejemplo: Fuerza=5, Magia=5, Agilidad=5 -> (5+5+5)*10 = 150
  // Ejemplo: Fuerza=12, Magia=3, Agilidad=5 -> (12+3+5)*10 = 200
  //
  // NOTA: El poder de combate siempre sera PUNTOS_TOTALES * 10 = 200 cuando
  // todos los puntos estan distribuidos, sin importar COMO se distribuyan.
  // Esto es intencional para mostrar que la distribucion importa por las
  // otras estadisticas (vida, mana, velocidad), no por el poder total.
  poderCombate = computed(() => this.atributos().reduce((total, attr) => total + attr.valor * 10, 0));

  // ==========================================================================
  // METODOS DE VALIDACION: puedeSubir y puedeBajar
  // ==========================================================================
  // Estos metodos retornan un BOOLEAN que indica si un atributo puede ser
  // aumentado o disminuido. Se usan en el template con [disabled] para
  // deshabilitar los botones + y - cuando la accion no es valida.
  //
  // PARA EL PROFESOR: Explicar por que son METODOS y no computed:
  // - Los computed no reciben parametros (dependen solo de signals).
  // - Estos metodos necesitan recibir el 'atributo' como parametro
  //   porque cada atributo tiene reglas diferentes (su propio valor actual).
  // - Se llaman desde el template dentro del @for, pasando el atributo actual.

  // puedeSubir: Verifica DOS condiciones con && (AND logico):
  //   1. puntosDisponibles() > 0  -> Aun quedan puntos por gastar
  //   2. atributo.valor < VALOR_MAXIMO -> El atributo no ha llegado al maximo (15)
  // AMBAS condiciones deben ser true para que el boton "+" este habilitado.
  //
  // Ejemplo: puntosDisponibles=3, Fuerza=10 -> true && true -> true (puede subir)
  // Ejemplo: puntosDisponibles=0, Fuerza=10 -> false && true -> false (no puede)
  // Ejemplo: puntosDisponibles=3, Fuerza=15 -> true && false -> false (no puede)
  puedeSubir(atributo: Atributo): boolean {
    return this.puntosDisponibles() > 0 && atributo.valor < this.VALOR_MAXIMO;
  }

  // puedeBajar: Verifica UNA condicion:
  //   1. atributo.valor > VALOR_MINIMO -> El atributo es mayor que el minimo (1)
  // No necesita verificar puntosDisponibles porque bajar siempre "libera" puntos.
  //
  // Ejemplo: Fuerza=5 -> 5 > 1 -> true (puede bajar)
  // Ejemplo: Fuerza=1 -> 1 > 1 -> false (no puede, ya esta al minimo)
  puedeBajar(atributo: Atributo): boolean {
    return atributo.valor > this.VALOR_MINIMO;
  }

  // ==========================================================================
  // METODOS DE ACTUALIZACION INMUTABLE: aumentarAtributo / disminuirAtributo
  // ==========================================================================
  // PATRON DE ACTUALIZACION INMUTABLE - Este es el concepto MAS IMPORTANTE
  // de este ejercicio. Vamos a desglosarlo paso a paso:
  //
  // PROBLEMA: Tenemos un signal con un array de objetos. Queremos cambiar
  // el 'valor' de UN solo objeto sin modificar el array original.
  //
  // POR QUE INMUTABILIDAD?
  //   - Angular detecta cambios comparando REFERENCIAS (===), no contenido.
  //   - Si hacemos atributos()[0].valor = 6, la referencia del array NO cambia.
  //   - Angular NO detectaria el cambio y NO actualizaria el template.
  //   - Necesitamos crear un NUEVO array para que Angular detecte el cambio.
  //
  // SOLUCION: .update() + .map() + spread operator
  //
  //   this.atributos.update(attrs =>         // 1. .update() nos da el array actual
  //     attrs.map(a =>                        // 2. .map() crea un NUEVO array
  //       a.nombre === atributo.nombre        // 3. Buscamos el atributo a modificar
  //         ? { ...a, valor: a.valor + 1 }    // 4. ENCONTRADO: spread + nuevo valor
  //         : a                               // 5. NO encontrado: dejamos igual
  //     )
  //   );
  //
  // PARA EL PROFESOR: Desglosar el spread operator { ...a, valor: a.valor + 1 }:
  //   - { ...a } copia TODAS las propiedades de 'a' en un nuevo objeto
  //   - { ...a, valor: a.valor + 1 } sobreescribe SOLO 'valor' con el nuevo valor
  //   - El resultado es un NUEVO objeto (nueva referencia) con el valor actualizado
  //   - Las demas propiedades (nombre, min, max, icono, etc.) quedan intactas

  // aumentarAtributo: Sube el valor del atributo en 1.
  // Primero valida con un if (misma logica que puedeSubir).
  // Luego aplica el patron inmutable descrito arriba.
  aumentarAtributo(atributo: Atributo) {
    if (this.puntosDisponibles() > 0 && atributo.valor < this.VALOR_MAXIMO) {
      this.atributos.update(attrs =>
        attrs.map(a =>
          a.nombre === atributo.nombre ? { ...a, valor: a.valor + 1 } : a
        )
      );
    }
  }

  // disminuirAtributo: Baja el valor del atributo en 1.
  // Misma estructura que aumentarAtributo pero con valor - 1.
  // Solo valida que el valor sea mayor al minimo.
  disminuirAtributo(atributo: Atributo) {
    if (atributo.valor > this.VALOR_MINIMO) {
      this.atributos.update(attrs =>
        attrs.map(a =>
          a.nombre === atributo.nombre ? { ...a, valor: a.valor - 1 } : a
        )
      );
    }
  }

  // ==========================================================================
  // METODO RESETEAR: resetearAtributos
  // ==========================================================================
  // Restablece TODOS los atributos a su valor inicial (5).
  // Usa .map() con spread para crear nuevos objetos donde SOLO cambia 'valor'.
  //
  // Desglose: attrs.map(a => ({ ...a, valor: 5 }))
  //   - Recorre cada atributo del array
  //   - Para CADA uno, crea un nuevo objeto con spread (...a) y sobreescribe valor a 5
  //   - TODOS los atributos se resetean, no solo uno
  //
  // NOTA: Los parentesis alrededor de ({ ...a, valor: 5 }) son NECESARIOS.
  // Sin ellos, JavaScript confundiria las llaves {} con un bloque de codigo
  // en vez de un objeto literal. Es un detalle comun que causa errores.
  resetearAtributos() {
    this.atributos.update(attrs => attrs.map(a => ({ ...a, valor: 5 })));
  }

  // ==========================================================================
  // METODO DISTRIBUIR ALEATORIAMENTE: distribuirAleatoriamente
  // ==========================================================================
  // Algoritmo que reparte los 20 puntos de forma aleatoria entre los 3 atributos.
  //
  // PASO 1: Poner todos los atributos al valor MINIMO (1).
  //   - Esto garantiza que ningun atributo quede en 0.
  //   - Se actualiza el signal inmediatamente (aunque se sobreescribira al final).
  //
  // PASO 2: Calcular los puntos sobrantes.
  //   - puntosRestantes = 20 - (1 * 3) = 17 puntos por distribuir
  //
  // PASO 3: Bucle while que distribuye los puntos uno a uno.
  //   - En cada iteracion, elige un indice aleatorio (0, 1 o 2).
  //   - Si ese atributo no ha llegado al maximo (15), le suma 1.
  //   - Si ya esta al maximo, el bucle sigue sin descontar (reintenta).
  //
  // PASO 4: Actualizar el signal con los valores finales.
  //   - Crea un nuevo array con spread + los valores calculados.
  //
  // PARA EL PROFESOR: Preguntar a los alumnos:
  //   - "Que pasa si un atributo ya esta en 15 y el random lo elige?"
  //     -> No suma, el while sigue intentando con otro indice.
  //   - "El bucle puede ser infinito?"
  //     -> No, porque 17 puntos entre 3 atributos (max 15 cada uno) siempre caben.
  //     -> Maximo posible: 15 + 15 + 15 = 45, y solo repartimos 17.
  distribuirAleatoriamente() {
    // Paso 1: Resetear todos los atributos al minimo
    this.atributos.update(attrs => attrs.map(a => ({ ...a, valor: this.VALOR_MINIMO })));

    // Paso 2: Calcular cuantos puntos hay que distribuir despues del minimo
    let puntosRestantes = this.PUNTOS_TOTALES - (this.VALOR_MINIMO * 3);
    const valores = [this.VALOR_MINIMO, this.VALOR_MINIMO, this.VALOR_MINIMO];

    // Paso 3: Distribuir punto por punto de forma aleatoria
    while (puntosRestantes > 0) {
      const idx = Math.floor(Math.random() * 3);
      if (valores[idx] < this.VALOR_MAXIMO) {
        valores[idx]++;
        puntosRestantes--;
      }
    }

    // Paso 4: Actualizar el signal con los valores finales calculados
    // Usamos spread en cada objeto para mantener las propiedades originales
    // (nombre, icono, descripcion, color, min, max) y solo cambiar 'valor'.
    this.atributos.update(attrs => [
      { ...attrs[0], valor: valores[0] },
      { ...attrs[1], valor: valores[1] },
      { ...attrs[2], valor: valores[2] }
    ]);
  }

  // ==========================================================================
  // METODO APLICAR BUILD PREDEFINIDO: aplicarBuild
  // ==========================================================================
  // Aplica una distribucion de puntos predefinida segun el tipo de personaje.
  //
  // PARAMETRO TIPADO CON UNION TYPE: tipo: 'guerrero' | 'mago' | 'ladron'
  //   - TypeScript restringe el parametro a SOLO estos 3 strings.
  //   - Si alguien llama aplicarBuild('arquero'), TypeScript da error en compilacion.
  //   - En el template se llama con: (click)="aplicarBuild('guerrero')"
  //
  // SWITCH DENTRO DE signal.update():
  //   - Usamos switch/case para elegir la distribucion segun el tipo.
  //   - Cada case retorna un NUEVO array con los valores predefinidos.
  //   - El default retorna el array sin cambios (buena practica defensiva).
  //
  // NOTA AVANZADA: Dentro del update() tambien llamamos a this.clasePersonaje.set().
  //   - Esto es posible pero debemos tener cuidado.
  //   - Estamos modificando OTRO signal dentro del callback de update de ESTE signal.
  //   - Funciona correctamente, pero en aplicaciones mas complejas podria causar
  //     ciclos de dependencias. Aqui es seguro porque clasePersonaje no depende
  //     de atributos.
  //
  // DISTRIBUCION DE PUNTOS (siempre suman 20):
  //   - Guerrero: Fuerza=12, Magia=3, Agilidad=5  (12+3+5=20)
  //   - Mago:     Fuerza=3,  Magia=12, Agilidad=5  (3+12+5=20)
  //   - Ladron:   Fuerza=5,  Magia=3,  Agilidad=12 (5+3+12=20)
  aplicarBuild(tipo: 'guerrero' | 'mago' | 'ladron') {
    this.atributos.update(attrs => {
      switch (tipo) {
        case 'guerrero':
          this.clasePersonaje.set('Guerrero');
          return [{ ...attrs[0], valor: 12 }, { ...attrs[1], valor: 3 }, { ...attrs[2], valor: 5 }];
        case 'mago':
          this.clasePersonaje.set('Mago');
          return [{ ...attrs[0], valor: 3 }, { ...attrs[1], valor: 12 }, { ...attrs[2], valor: 5 }];
        case 'ladron':
          this.clasePersonaje.set('Ladron');
          return [{ ...attrs[0], valor: 5 }, { ...attrs[1], valor: 3 }, { ...attrs[2], valor: 12 }];
        default:
          return attrs;
      }
    });
  }

  // ==========================================================================
  // METODO CONFIRMAR PERSONAJE: confirmarPersonaje
  // ==========================================================================
  // Muestra un resumen del personaje creado si todos los puntos fueron gastados.
  //
  // VALIDACION CON COMPUTED:
  //   - Verifica puntosDisponibles() === 0 antes de confirmar.
  //   - Si quedan puntos sin gastar, muestra un mensaje de error.
  //
  // TEMPLATE LITERALS (backticks):
  //   - Usamos backticks (` `) para crear strings multilinea con interpolacion.
  //   - ${expresion} inserta el resultado de una expresion JavaScript.
  //   - \n crea saltos de linea dentro del alert.
  //
  // ACCESO A VALORES:
  //   - this.clasePersonaje() -> llama al signal para obtener su valor
  //   - this.atributos()[0].valor -> llama al signal, accede al primer elemento, lee 'valor'
  //   - this.poderCombate() -> llama al computed para obtener su valor calculado
  //
  // PARA EL PROFESOR: Notar que tanto signals como computed se llaman como funciones ()
  // para obtener su valor. Esta es la API de signals en Angular.
  confirmarPersonaje() {
    if (this.puntosDisponibles() === 0) {
      alert(`Personaje creado!\nClase: ${this.clasePersonaje()}\nFuerza: ${this.atributos()[0].valor}\nMagia: ${this.atributos()[1].valor}\nAgilidad: ${this.atributos()[2].valor}\nPoder: ${this.poderCombate()}`);
    } else {
      alert('Debes gastar todos los puntos disponibles antes de continuar');
    }
  }
}
