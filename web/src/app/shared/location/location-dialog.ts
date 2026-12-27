import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { CITIES, City, DEFAULT_CITY } from '../../core/location/cities';
import { GeoPoint } from '../../core/location/geo-point';
import { ViewerLocation } from '../../core/location/viewer-location';
import { LocationPicker } from './location-picker';

/** Lets the user say where they are without sharing their device's position. */
@Component({
  selector: 'app-location-dialog',
  imports: [LocationPicker],
  templateUrl: './location-dialog.html',
  styleUrl: './location-dialog.scss',
})
export class LocationDialog {
  private readonly viewer = inject(ViewerLocation);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly cities = CITIES;
  protected readonly isOpen = signal(false);
  protected readonly point = signal<GeoPoint>(DEFAULT_CITY);

  open(): void {
    this.point.set(this.viewer.point() ?? DEFAULT_CITY);
    this.isOpen.set(true);
    this.dialog().nativeElement.showModal();
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected chooseCity({ name, latitude, longitude }: City): void {
    this.viewer.choose({ latitude, longitude, label: name });
    this.close();
  }

  protected choosePoint(): void {
    this.viewer.choose({ ...this.point(), label: 'the place you chose' });
    this.close();
  }
}
