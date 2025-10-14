import { Component, OnInit } from '@angular/core';
import { ClinicsService } from '../../services/clinics.service';
import { Clinic } from '../../models/clinic.model';

@Component({
    selector: 'app-sidebar',
    templateUrl: './sidebar.component.html',
    styleUrls: ['./sidebar.component.css']
})
export class SidebarComponent implements OnInit {
    clinics: Clinic[] = [];
    loading: boolean = false;
    error: string = '';
    selectedClinic: Clinic | null = null;

    constructor(private clinicsService: ClinicsService) { }

    ngOnInit(): void {
        this.loadClinics();
        this.subscribeToSelectedClinic();
    }

    loadClinics(filters?: { localidad?: string; search?: string }): void {
        this.loading = true;
        this.error = '';

        this.clinicsService.getClinics(filters).subscribe({
            next: (response) => {
                if (response.success) {
                    this.clinics = response.data;
                }
                this.loading = false;
            },
            error: (err) => {
                this.error = 'Error al cargar los consultorios. Verifica que el servidor esté corriendo.';
                console.error('Error:', err);
                this.loading = false;
            }
        });
    }

    onFilterChange(filters: { localidad?: string; search?: string }): void {
        this.loadClinics(filters);
    }

    onClinicSelect(clinic: Clinic): void {
        this.clinicsService.selectClinic(clinic);
    }

    private subscribeToSelectedClinic(): void {
        this.clinicsService.selectedClinic$.subscribe(clinic => {
            this.selectedClinic = clinic;
        });
    }
}

