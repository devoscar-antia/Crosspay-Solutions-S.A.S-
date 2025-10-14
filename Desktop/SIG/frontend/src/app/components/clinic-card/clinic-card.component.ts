import { Component, Input, Output, EventEmitter } from '@angular/core';
import { Clinic } from '../../models/clinic.model';

@Component({
    selector: 'app-clinic-card',
    templateUrl: './clinic-card.component.html',
    styleUrls: ['./clinic-card.component.css']
})
export class ClinicCardComponent {
    @Input() clinic!: Clinic;
    @Input() selected: boolean = false;
    @Output() clinicSelected = new EventEmitter<Clinic>();

    onCardClick(): void {
        this.clinicSelected.emit(this.clinic);
    }

    onReviewSubmitted(): void {
        // Este método se puede usar para recargar datos o mostrar notificaciones
        console.log('Reseña enviada para:', this.clinic.nombre);
    }
}

