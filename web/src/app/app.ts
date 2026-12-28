import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastOutlet } from './core/toast/toast-outlet';
import { MapComponent } from './shared/map/map';

@Component({
  selector: 'app-root',
  imports: [MapComponent, RouterOutlet, ToastOutlet],
  template: `
    <app-map />
    <router-outlet />
    <app-toast-outlet />
  `,
})
export class App {}
