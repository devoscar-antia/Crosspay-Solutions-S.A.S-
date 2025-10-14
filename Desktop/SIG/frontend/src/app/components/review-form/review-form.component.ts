import { Component, OnInit, Input, Output, EventEmitter } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ClinicsService } from '../../services/clinics.service';
import { NotificationService } from '../../services/notification.service';
import { Clinic } from '../../models/clinic.model';

@Component({
    selector: 'app-review-form',
    templateUrl: './review-form.component.html',
    styleUrls: ['./review-form.component.css']
})
export class ReviewFormComponent implements OnInit {
    @Input() clinic: Clinic | null = null;
    @Output() reviewSubmitted = new EventEmitter<void>();

    reviewForm: FormGroup;
    isSubmitting = false;
    showForm = false;

    constructor(
        private fb: FormBuilder,
        private clinicsService: ClinicsService,
        private notificationService: NotificationService
    ) {
        this.reviewForm = this.fb.group({
            reviewer_name: ['', [Validators.required, Validators.minLength(2)]],
            rating: [5, [Validators.required, Validators.min(1), Validators.max(5)]],
            comment: ['', [Validators.required, Validators.minLength(10)]],
            experience: ['', [Validators.required, Validators.minLength(20)]],
            fecha_visita: ['', Validators.required]
        });
    }

    ngOnInit(): void {
        // Establecer fecha actual como predeterminada
        const today = new Date().toISOString().split('T')[0];
        this.reviewForm.patchValue({ fecha_visita: today });
    }

    toggleForm(): void {
        this.showForm = !this.showForm;
        if (!this.showForm) {
            this.reviewForm.reset();
            this.reviewForm.patchValue({
                rating: 5,
                fecha_visita: new Date().toISOString().split('T')[0]
            });
        }
    }

    onSubmit(): void {
        if (this.reviewForm.valid && this.clinic) {
            this.isSubmitting = true;

            const reviewData = {
                ...this.reviewForm.value,
                clinic_id: this.clinic.id
            };

            this.clinicsService.createReview(reviewData).subscribe({
                next: (response) => {
                    if (response.success) {
                        this.reviewForm.reset();
                        this.reviewForm.patchValue({
                            rating: 5,
                            fecha_visita: new Date().toISOString().split('T')[0]
                        });
                        this.showForm = false;
                        this.reviewSubmitted.emit();
                        this.notificationService.success(
                            '¡Reseña enviada!',
                            'Tu evaluación ha sido guardada exitosamente. Gracias por tu feedback.',
                            4000
                        );
                    }
                },
                error: (error) => {
                    console.error('Error al enviar reseña:', error);
                    this.notificationService.error(
                        'Error al enviar reseña',
                        'No se pudo guardar tu evaluación. Por favor, inténtalo de nuevo.',
                        6000
                    );
                },
                complete: () => {
                    this.isSubmitting = false;
                }
            });
        } else {
            this.markFormGroupTouched();
        }
    }

    private markFormGroupTouched(): void {
        Object.keys(this.reviewForm.controls).forEach(key => {
            const control = this.reviewForm.get(key);
            control?.markAsTouched();
        });
    }

    getStarsArray(): number[] {
        return Array(5).fill(0).map((_, i) => i + 1);
    }

    setRating(rating: number): void {
        this.reviewForm.patchValue({ rating });
    }

    isFieldInvalid(fieldName: string): boolean {
        const field = this.reviewForm.get(fieldName);
        return !!(field && field.invalid && field.touched);
    }

    getFieldError(fieldName: string): string {
        const field = this.reviewForm.get(fieldName);
        if (field && field.errors && field.touched) {
            if (field.errors['required']) return 'Este campo es obligatorio';
            if (field.errors['minlength']) return `Mínimo ${field.errors['minlength'].requiredLength} caracteres`;
            if (field.errors['min']) return 'Valor mínimo: 1';
            if (field.errors['max']) return 'Valor máximo: 5';
        }
        return '';
    }
}
