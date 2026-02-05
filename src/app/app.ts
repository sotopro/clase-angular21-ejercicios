/**
 * COMPONENTE RAIZ DE LA APLICACION
 * =================================
 *
 * Este es el componente principal que Angular renderiza primero.
 * Su template contiene:
 *   1. La barra de navegacion (con links a cada ejercicio)
 *   2. <router-outlet> donde se cargan los componentes de cada ruta
 *
 * CONCEPTOS CLAVE:
 *
 * - standalone: true (implicito en Angular 21)
 *   No necesita un NgModule. El componente se declara a si mismo.
 *
 * - imports: [RouterOutlet, RouterLink, RouterLinkActive]
 *   En standalone components, los imports van directamente en el componente.
 *   - RouterOutlet: Directiva que marca DONDE se renderizan los componentes de las rutas
 *   - RouterLink: Directiva que convierte <a> en links de navegacion SPA (sin recargar)
 *   - RouterLinkActive: Agrega una clase CSS cuando el link corresponde a la ruta activa
 *
 * DIFERENCIA CON HTML NORMAL:
 *   <a href="/trading">       -> Recarga toda la pagina (comportamiento MPA)
 *   <a routerLink="/trading"> -> Cambia solo el contenido dentro de <router-outlet> (SPA)
 */
import { Component } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {}
