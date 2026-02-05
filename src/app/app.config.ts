/**
 * CONFIGURACION GLOBAL DE LA APLICACION
 * ======================================
 *
 * Este archivo reemplaza al antiguo AppModule.
 * Aqui registramos los "providers" (servicios globales) que toda la app necesita.
 *
 * PROVIDERS CONFIGURADOS:
 *
 * 1. provideBrowserGlobalErrorListeners()
 *    - Captura errores globales del navegador (errores no manejados, rechazos de promesas)
 *    - Es una buena practica incluirlo siempre
 *
 * 2. provideRouter(routes)
 *    - Habilita el sistema de rutas de Angular
 *    - Recibe el arreglo de rutas definido en app.routes.ts
 *    - Sin esto, <router-outlet> y routerLink no funcionarian
 *
 * NOTA: Si necesitaramos HttpClient (para llamadas a APIs), agregariamos:
 *   provideHttpClient(withFetch())
 */
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes)
  ]
};
