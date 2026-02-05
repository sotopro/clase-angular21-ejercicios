/**
 * PUNTO DE ENTRADA DE LA APLICACION ANGULAR
 * ==========================================
 *
 * Este archivo es el primero que se ejecuta cuando la aplicacion arranca.
 *
 * En Angular 21, ya NO usamos NgModules (como AppModule).
 * En su lugar, usamos la funcion bootstrapApplication() que:
 *   1. Recibe el componente raiz (App) - el primer componente que se renderiza
 *   2. Recibe la configuracion (appConfig) - donde registramos servicios globales
 *
 * DIFERENCIA CON ANGULARJS:
 *   - AngularJS: angular.module('app', []).controller(...)
 *   - Angular 21: bootstrapApplication(App, appConfig)
 */
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));
