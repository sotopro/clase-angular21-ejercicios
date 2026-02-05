/**
 * ============================================================================
 * EJERCICIO 2: STREAMING APP (tipo Netflix)
 * ============================================================================
 *
 * CONCEPTOS QUE SE ENSENAN EN ESTE EJERCICIO:
 * --------------------------------------------
 * 1. Signal arrays: como manejar listas de objetos con signal<T[]>()
 * 2. computed() para datos derivados: filtrado reactivo y categorias unicas
 * 3. Actualizaciones inmutables: como modificar objetos dentro de un array
 *    sin mutar el array original (usando .map() y spread operator)
 * 4. Interfaces de TypeScript para definir la forma de nuestros datos
 * 5. Signals con valor null: signal<T | null>(null) para valores opcionales
 *
 * NOTA IMPORTANTE SOBRE EL CARACTER "n" CON TILDE (enie):
 * --------------------------------------------------------
 * Originalmente, la propiedad "anio" se llamaba "ano" (con enie).
 * Sin embargo, el lexer de templates de Angular NO soporta el caracter
 * especial "n" (enie) en nombres de propiedades usadas dentro de
 * interpolaciones {{ }}. Al intentar usar {{ pelicula.ano }} en el
 * template HTML, Angular lanza un error de parseo porque su lexer
 * no reconoce caracteres Unicode especiales como la enie en
 * identificadores de expresiones.
 *
 * SOLUCION: Renombramos la propiedad a "anio" (sin enie).
 * Esta es una limitacion real del compilador de templates de Angular
 * que los estudiantes deben conocer. Como regla general, eviten usar
 * caracteres especiales (acentos, enies, etc.) en nombres de
 * propiedades, metodos o variables que se usen en templates.
 * Pueden usar estos caracteres en strings/valores, pero NO en
 * nombres de identificadores del template.
 * ============================================================================
 */

// ============================================================================
// IMPORTACIONES
// ============================================================================
// 'signal' y 'computed' son las primitivas reactivas de Angular 21.
// - signal: crea un valor reactivo que Angular rastrea automaticamente.
// - computed: crea un valor derivado que se recalcula cuando sus dependencias cambian.
// CommonModule se importa para tener acceso a directivas comunes de Angular.
import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

// ============================================================================
// INTERFAZ: Pelicula
// ============================================================================
// En TypeScript, una 'interface' define la FORMA (shape) de un objeto.
// Esto nos da SEGURIDAD DE TIPOS: si intentamos crear una pelicula
// sin alguna de estas propiedades, TypeScript nos avisara con un error
// en tiempo de compilacion (antes de que la app se ejecute).
//
// Ventajas de usar interfaces:
// - Autocompletado en el editor (IntelliSense)
// - Errores tempranos si escribimos mal un nombre de propiedad
// - Documentacion implicita: cualquier desarrollador sabe que forma
//   tienen los datos con solo ver la interfaz
interface Pelicula {
  id: number;          // Identificador unico de la pelicula
  titulo: string;      // Nombre de la pelicula
  sinopsis: string;    // Descripcion breve de la trama
  anio: number;        // Anio de estreno (usamos "anio" en vez de "ano", ver nota arriba)
  categoria: string;   // Genero: 'Ciencia Ficcion', 'Accion', 'Drama', etc.
  calificacion: number; // Puntuacion de 0 a 10
  imagen: string;      // Emoji que representa la pelicula (en una app real seria una URL)
  esFavorita: boolean; // Indica si el usuario la marco como favorita
}

// ============================================================================
// COMPONENTE: StreamingApp
// ============================================================================
// standalone: true -> Este componente no necesita un NgModule.
//   En Angular 21, todos los componentes son standalone por defecto.
// templateUrl -> Apunta al archivo HTML del template.
// styleUrl -> Apunta al archivo CSS de estilos.
@Component({
  selector: 'app-streaming-app',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './streaming-app.html',
  styleUrl: './streaming-app.css'
})
export class StreamingApp {

  // ==========================================================================
  // SIGNAL: peliculas (Array de objetos)
  // ==========================================================================
  // signal<Pelicula[]>([...]) crea un signal cuyo valor es un ARRAY de peliculas.
  //
  // CONCEPTO CLAVE: Un signal de array funciona como cualquier otro signal,
  // pero su valor es una lista completa. Para que Angular detecte cambios,
  // necesitamos reemplazar el array completo (actualizacion inmutable),
  // NO mutar el array existente.
  //
  // MAL (mutacion):  this.peliculas().push(nuevaPelicula)  // Angular NO detecta el cambio
  // BIEN (inmutable): this.peliculas.update(arr => [...arr, nuevaPelicula])  // Angular SI detecta
  peliculas = signal<Pelicula[]>([
    { id: 1, titulo: 'Inception', sinopsis: 'Un ladron que roba secretos corporativos a traves del uso de la tecnologia de compartir suenos recibe la tarea inversa de plantar una idea en la mente de un CEO.', anio: 2010, categoria: 'Ciencia Ficcion', calificacion: 8.8, imagen: '🎬', esFavorita: false },
    { id: 2, titulo: 'Interstellar', sinopsis: 'Un equipo de exploradores viaja a traves de un agujero de gusano en el espacio en un intento de garantizar la supervivencia de la humanidad.', anio: 2014, categoria: 'Ciencia Ficcion', calificacion: 8.6, imagen: '🚀', esFavorita: false },
    { id: 3, titulo: 'The Dark Knight', sinopsis: 'Cuando la amenaza conocida como el Joker emerge de su misterioso pasado, causa estragos y caos en la gente de Gotham.', anio: 2008, categoria: 'Accion', calificacion: 9.0, imagen: '🦇', esFavorita: false },
    { id: 4, titulo: 'Parasite', sinopsis: 'La codicia y la discriminacion de clase amenazan la relacion simbiotica recien formada entre la adinerada familia Park y el clan empobrecido Kim.', anio: 2019, categoria: 'Drama', calificacion: 8.6, imagen: '🎭', esFavorita: false },
    { id: 5, titulo: 'The Matrix', sinopsis: 'Un hacker de computadoras aprende de misteriosos rebeldes sobre la verdadera naturaleza de su realidad y su papel en la guerra contra sus controladores.', anio: 1999, categoria: 'Ciencia Ficcion', calificacion: 8.7, imagen: '💊', esFavorita: false },
    { id: 6, titulo: 'Pulp Fiction', sinopsis: 'Las vidas de dos sicarios de la mafia, un boxeador, la esposa de un gangster y dos bandidos de restaurantes se entrelazan en cuatro historias de violencia y redencion.', anio: 1994, categoria: 'Drama', calificacion: 8.9, imagen: '🔫', esFavorita: false }
  ]);

  // ==========================================================================
  // SIGNAL: peliculaSeleccionada (valor nullable)
  // ==========================================================================
  // signal<Pelicula | null>(null) es el PATRON para signals opcionales/nullable.
  //
  // El tipo union "Pelicula | null" le dice a TypeScript:
  //   "Este signal puede contener una Pelicula O puede ser null"
  //
  // Empezamos con null porque al inicio no hay ninguna pelicula seleccionada.
  // Cuando el usuario pasa el mouse por encima de una tarjeta, se asigna
  // la pelicula correspondiente. Cuando cierra el panel, vuelve a null.
  //
  // En el template, usaremos el operador de asercion no-null (!)
  // para decirle a TypeScript: "yo se que en este punto NO es null"
  // Ejemplo: peliculaSeleccionada()!.titulo
  peliculaSeleccionada = signal<Pelicula | null>(null);

  // Signal simple de tipo string para el filtro de categoria activo
  categoriaFiltro = signal<string>('Todas');

  // ==========================================================================
  // COMPUTED: categorias (valores unicos derivados del array)
  // ==========================================================================
  // computed() crea un valor DERIVADO que se recalcula automaticamente
  // cada vez que sus dependencias (signals leidos dentro) cambian.
  //
  // Aqui derivamos la lista de categorias unicas a partir del array de peliculas:
  // 1. .map(p => p.categoria) -> Extraemos solo las categorias: ['Ciencia Ficcion', 'Ciencia Ficcion', 'Accion', ...]
  // 2. new Set(cats) -> Set elimina duplicados automaticamente: {'Ciencia Ficcion', 'Accion', 'Drama'}
  // 3. ...new Set(cats) -> Spread operator convierte el Set de vuelta a un array
  // 4. ['Todas', ...] -> Agregamos 'Todas' al inicio para poder quitar el filtro
  //
  // VENTAJA: Si agregaramos una pelicula con una nueva categoria (ej: 'Terror'),
  // esta lista se actualizaria AUTOMATICAMENTE sin codigo adicional.
  categorias = computed(() => {
    const cats = this.peliculas().map(p => p.categoria);
    return ['Todas', ...new Set(cats)];
  });

  // ==========================================================================
  // COMPUTED: peliculasFiltradas (filtrado reactivo)
  // ==========================================================================
  // Este computed depende de DOS signals: categoriaFiltro y peliculas.
  // Se recalcula automaticamente cuando CUALQUIERA de los dos cambia.
  //
  // Si el filtro es 'Todas', retorna todas las peliculas.
  // Si no, filtra solo las que coinciden con la categoria seleccionada.
  //
  // NOTA: Este es el poder de la reactividad declarativa. En vez de
  // llamar manualmente una funcion de filtrado cada vez que algo cambia,
  // simplemente DECLARAMOS como se calcula el resultado y Angular
  // se encarga de mantenerlo actualizado.
  peliculasFiltradas = computed(() => {
    const filtro = this.categoriaFiltro();
    if (filtro === 'Todas') return this.peliculas();
    return this.peliculas().filter(p => p.categoria === filtro);
  });

  // ==========================================================================
  // COMPUTED: favoritas y totalFavoritas (cadena de computeds)
  // ==========================================================================
  // Un computed puede depender de otro computed. Aqui:
  // - 'favoritas' filtra las peliculas favoritas del array principal
  // - 'totalFavoritas' cuenta cuantas favoritas hay (depende de 'favoritas')
  //
  // Esto forma una CADENA REACTIVA:
  //   peliculas (signal) -> favoritas (computed) -> totalFavoritas (computed)
  // Cuando peliculas cambia, ambos computeds se recalculan en cascada.
  favoritas = computed(() => this.peliculas().filter(p => p.esFavorita));
  totalFavoritas = computed(() => this.favoritas().length);

  // ==========================================================================
  // METODO: verDetalles - Seleccionar una pelicula
  // ==========================================================================
  // Usa .set() para asignar directamente un nuevo valor al signal.
  // Cuando se llama este metodo, peliculaSeleccionada pasa de null
  // a contener la pelicula seleccionada, y el panel de preview se muestra.
  verDetalles(pelicula: Pelicula) {
    this.peliculaSeleccionada.set(pelicula);
  }

  // ==========================================================================
  // METODO: cerrarDetalles - Limpiar la seleccion
  // ==========================================================================
  // Al asignar null, el @if del template deja de mostrar el panel de preview.
  cerrarDetalles() {
    this.peliculaSeleccionada.set(null);
  }

  // ==========================================================================
  // METODO: toggleFavorita - Actualizacion inmutable de un objeto en un array
  // ==========================================================================
  // ESTE ES UNO DE LOS PATRONES MAS IMPORTANTES DEL EJERCICIO.
  //
  // PROBLEMA: Queremos cambiar la propiedad 'esFavorita' de UNA pelicula
  // especifica dentro del array. Pero si mutamos el objeto directamente:
  //   pelicula.esFavorita = !pelicula.esFavorita  // MAL - Angular no detecta el cambio
  //
  // SOLUCION: Usamos .update() con .map() para crear un NUEVO array
  // donde el objeto modificado es tambien un NUEVO objeto:
  //
  // Paso a paso:
  // 1. .update(peliculas => ...) recibe el array actual y debe retornar uno nuevo
  // 2. .map(p => ...) recorre CADA pelicula del array
  // 3. Si p.id coincide con la pelicula que queremos cambiar:
  //    { ...p, esFavorita: !p.esFavorita }
  //    -> Spread (...p) copia TODAS las propiedades del objeto original
  //    -> esFavorita: !p.esFavorita SOBREESCRIBE solo esa propiedad
  //    -> El resultado es un NUEVO objeto (no una mutacion del original)
  // 4. Si NO coincide, retorna 'p' sin cambios
  //
  // Este patron es fundamental en programacion reactiva y tambien se usa
  // en React, Redux, NgRx, y cualquier sistema basado en inmutabilidad.
  toggleFavorita(pelicula: Pelicula) {
    this.peliculas.update(peliculas =>
      peliculas.map(p =>
        p.id === pelicula.id ? { ...p, esFavorita: !p.esFavorita } : p
      )
    );
  }

  // ==========================================================================
  // METODO: filtrarPorCategoria - Cambiar el filtro activo
  // ==========================================================================
  // Simplemente actualiza el signal de filtro con .set().
  // Gracias a que peliculasFiltradas es un computed que depende de
  // categoriaFiltro, la lista de peliculas mostradas se actualiza
  // AUTOMATICAMENTE cuando este signal cambia.
  filtrarPorCategoria(categoria: string) {
    this.categoriaFiltro.set(categoria);
  }

  // ==========================================================================
  // METODO: reproducir - Simular la reproduccion
  // ==========================================================================
  // En una app real, esto navegaria a un reproductor de video.
  // Aqui simplemente mostramos un alert con el titulo.
  // Nota el uso de template literals (backticks ``) para interpolar
  // la variable pelicula.titulo dentro del string.
  reproducir(pelicula: Pelicula) {
    alert(`Reproduciendo: ${pelicula.titulo}`);
  }
}
