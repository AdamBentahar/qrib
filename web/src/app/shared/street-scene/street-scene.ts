import { Component } from '@angular/core';

/** A sunlit wall with tiles at its foot and bougainvillea hanging over it. For moments, not for work. */
@Component({
  selector: 'app-street-scene',
  template: `
    <img class="flowers" src="art/bougainvillea.svg" alt="" width="760" height="620" />
    <div class="content"><ng-content /></div>
    <div class="tiles"></div>
  `,
  styleUrl: './street-scene.scss',
})
export class StreetScene {}
