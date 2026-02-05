/**
 * DEFINICION DE RUTAS DE LA APLICACION
 * =====================================
 *
 * Las rutas conectan URLs del navegador con componentes de Angular.
 * Cuando el usuario navega a una URL, Angular carga el componente correspondiente.
 *
 * ESTRUCTURA DE UNA RUTA:
 *   { path: 'url', component: Componente, title: 'Titulo de la pestana' }
 *
 * RUTAS ESPECIALES:
 *   - path: ''        -> Ruta por defecto (raiz del sitio)
 *   - path: '**'      -> Wildcard: captura cualquier ruta no definida (404)
 *   - redirectTo       -> Redirige automaticamente a otra ruta
 *   - pathMatch: 'full' -> Solo hace match si la URL completa coincide
 *
 * FLUJO DE NAVEGACION:
 *   Usuario escribe /trading -> Angular carga TradingSimulator dentro de <router-outlet>
 *   Usuario escribe /streaming -> Angular carga StreamingApp dentro de <router-outlet>
 *   Usuario escribe /algo-raro -> Redirige a /trading (wildcard **)
 */
import { Routes } from '@angular/router';
import { TradingSimulator } from './trading-simulator/trading-simulator';
import { StreamingApp } from './streaming-app/streaming-app';
import { PasswordValidator } from './password-validator/password-validator';
import { AgenteSecreto } from './agente-secreto/agente-secreto';
import { RpgConstructor } from './rpg-constructor/rpg-constructor';
import { DeliverySimulator } from './delivery-simulator/delivery-simulator';

export const routes: Routes = [
  // Cada ruta mapea un path URL a un componente standalone
  { path: 'trading', component: TradingSimulator, title: 'Simulador de Trading' },
  { path: 'streaming', component: StreamingApp, title: 'Sistema de Streaming' },
  { path: 'password', component: PasswordValidator, title: 'Validador de Password' },
  { path: 'agente', component: AgenteSecreto, title: 'Dashboard Agente Secreto' },
  { path: 'rpg', component: RpgConstructor, title: 'Constructor RPG' },
  { path: 'delivery', component: DeliverySimulator, title: 'Simulador de Delivery' },

  // Ruta por defecto: cuando entras a localhost:4200/ redirige a /trading
  { path: '', redirectTo: '/trading', pathMatch: 'full' },

  // Wildcard: cualquier URL que no coincida con las anteriores redirige a /trading
  { path: '**', redirectTo: '/trading' }
];
