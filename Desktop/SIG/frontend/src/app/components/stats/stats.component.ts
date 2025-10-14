import { Component, OnInit } from '@angular/core';
import { ClinicsService } from '../../services/clinics.service';
import { LocalidadStats } from '../../models/clinic.model';

@Component({
    selector: 'app-stats',
    templateUrl: './stats.component.html',
    styleUrls: ['./stats.component.css']
})
export class StatsComponent implements OnInit {
    stats: LocalidadStats[] = [];
    totalClinics: number = 0;
    loading: boolean = false;
    showDetails: boolean = false;

    constructor(private clinicsService: ClinicsService) { }

    ngOnInit(): void {
        this.loadStats();
    }

    loadStats(): void {
        this.loading = true;

        this.clinicsService.getStatsByLocalidad().subscribe({
            next: (response) => {
                if (response.success) {
                    this.stats = response.data;
                    this.totalClinics = this.stats.reduce((sum, stat) => sum + stat.total_consultorios, 0);
                }
                this.loading = false;
            },
            error: (err) => {
                console.error('Error al cargar estadísticas:', err);
                this.loading = false;
            }
        });
    }

    toggleDetails(): void {
        this.showDetails = !this.showDetails;
    }
}

