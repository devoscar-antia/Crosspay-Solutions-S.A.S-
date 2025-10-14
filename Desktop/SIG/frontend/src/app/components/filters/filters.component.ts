import { Component, Output, EventEmitter, OnInit } from '@angular/core';

@Component({
    selector: 'app-filters',
    templateUrl: './filters.component.html',
    styleUrls: ['./filters.component.css']
})
export class FiltersComponent implements OnInit {
    @Output() filterChange = new EventEmitter<{ localidad?: string; search?: string }>();

    searchText: string = '';
    selectedLocalidad: string = '';

    // Localidades de Bogotá
    localidades: string[] = [
        'Usaquén',
        'Chapinero',
        'Santa Fe',
        'San Cristóbal',
        'Usme',
        'Tunjuelito',
        'Bosa',
        'Kennedy',
        'Fontibón',
        'Engativá',
        'Suba',
        'Barrios Unidos',
        'Teusaquillo',
        'Los Mártires',
        'Antonio Nariño',
        'Puente Aranda',
        'La Candelaria',
        'Rafael Uribe Uribe',
        'Ciudad Bolívar',
        'Sumapaz'
    ];

    ngOnInit(): void {
        this.applyFilters();
    }

    onSearchChange(): void {
        this.applyFilters();
    }

    onLocalidadChange(): void {
        this.applyFilters();
    }

    clearFilters(): void {
        this.searchText = '';
        this.selectedLocalidad = '';
        this.applyFilters();
    }

    private applyFilters(): void {
        const filters: { localidad?: string; search?: string } = {};

        if (this.selectedLocalidad) {
            filters.localidad = this.selectedLocalidad;
        }

        if (this.searchText.trim()) {
            filters.search = this.searchText.trim();
        }

        this.filterChange.emit(filters);
    }
}

