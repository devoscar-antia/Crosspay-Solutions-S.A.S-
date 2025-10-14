import { Component, OnInit, OnDestroy } from '@angular/core';
import * as L from 'leaflet';
import { ClinicsService } from '../../services/clinics.service';
import { Clinic } from '../../models/clinic.model';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-map',
    templateUrl: './map.component.html',
    styleUrls: ['./map.component.css']
})
export class MapComponent implements OnInit, OnDestroy {
    private map!: L.Map;
    private markers: L.Marker[] = [];
    private clinicsSubscription?: Subscription;
    private selectedClinicSubscription?: Subscription;

    // Centro de Bogotá
    private defaultCenter: L.LatLngExpression = [4.7110, -74.0721];
    private defaultZoom = 11;

    constructor(private clinicsService: ClinicsService) { }

    ngOnInit(): void {
        this.initMap();
        this.subscribeToClinicChanges();
        this.subscribeToSelectedClinic();
    }

    ngOnDestroy(): void {
        this.clinicsSubscription?.unsubscribe();
        this.selectedClinicSubscription?.unsubscribe();
    }

    private initMap(): void {
        // Inicializar el mapa
        this.map = L.map('map', {
            center: this.defaultCenter,
            zoom: this.defaultZoom
        });

        // Agregar capa de tiles (OpenStreetMap)
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '© OpenStreetMap contributors'
        }).addTo(this.map);

        // Fix para los iconos de Leaflet en Angular
        this.fixLeafletIconPath();
    }

    private fixLeafletIconPath(): void {
        // Crear icono personalizado más simple
        const iconDefault = L.divIcon({
            className: 'custom-marker',
            html: '<div style="background-color: #3388ff; width: 20px; height: 20px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>',
            iconSize: [20, 20],
            iconAnchor: [10, 10]
        });
        L.Marker.prototype.options.icon = iconDefault;
    }

    private subscribeToClinicChanges(): void {
        this.clinicsSubscription = this.clinicsService.clinics$.subscribe(clinics => {
            this.clearMarkers();
            this.addMarkers(clinics);
        });
    }

    private subscribeToSelectedClinic(): void {
        this.selectedClinicSubscription = this.clinicsService.selectedClinic$.subscribe(clinic => {
            if (clinic) {
                this.focusOnClinic(clinic);
            }
        });
    }

    private clearMarkers(): void {
        this.markers.forEach(marker => marker.remove());
        this.markers = [];
    }

    private addMarkers(clinics: Clinic[]): void {
        clinics.forEach(clinic => {
            const marker = L.marker([clinic.latitude, clinic.longitude])
                .addTo(this.map)
                .bindPopup(this.createPopupContent(clinic));

            marker.on('click', () => {
                this.clinicsService.selectClinic(clinic);
            });

            this.markers.push(marker);
        });

        // Ajustar vista si hay marcadores
        if (this.markers.length > 0) {
            const group = L.featureGroup(this.markers);
            this.map.fitBounds(group.getBounds(), { padding: [50, 50] });
        }
    }

    private createPopupContent(clinic: Clinic): string {
        return `
      <div class="popup-content">
        <h3>${clinic.nombre}</h3>
        <p><strong>📍 Dirección:</strong> ${clinic.direccion}</p>
        <p><strong>🏘️ Localidad:</strong> ${clinic.localidad}</p>
        ${clinic.telefono ? `<p><strong>📞 Teléfono:</strong> ${clinic.telefono}</p>` : ''}
        ${clinic.email ? `<p><strong>✉️ Email:</strong> ${clinic.email}</p>` : ''}
        ${clinic.horario ? `<p><strong>🕐 Horario:</strong><br>${clinic.horario}</p>` : ''}
        ${clinic.servicios && clinic.servicios.length > 0 ? `
          <p><strong>🏥 Servicios:</strong></p>
          <ul>
            ${clinic.servicios.map(s => `<li>${s}</li>`).join('')}
          </ul>
        ` : ''}
      </div>
    `;
    }

    private focusOnClinic(clinic: Clinic): void {
        this.map.setView([clinic.latitude, clinic.longitude], 15, {
            animate: true
        });

        // Abrir popup del marcador correspondiente
        const marker = this.markers.find(m => {
            const pos = m.getLatLng();
            return pos.lat === clinic.latitude && pos.lng === clinic.longitude;
        });

        if (marker) {
            marker.openPopup();
        }
    }
}

