import { Component, OnInit, Input, OnChanges, SimpleChanges } from '@angular/core';
import { ClinicsService } from '../../services/clinics.service';

export interface Review {
    id: number;
    clinic_id: number;
    reviewer_name: string;
    rating: number;
    comment: string;
    experience: string;
    fecha_visita: string;
    created_at: string;
}

@Component({
    selector: 'app-reviews-list',
    templateUrl: './reviews-list.component.html',
    styleUrls: ['./reviews-list.component.css']
})
export class ReviewsListComponent implements OnInit, OnChanges {
    @Input() clinicId: number | null = null;
    @Input() clinicName: string = '';

    reviews: Review[] = [];
    loading = false;
    showReviews = false;
    averageRating = 0;
    totalReviews = 0;

    constructor(private clinicsService: ClinicsService) { }

    ngOnInit(): void {
        if (this.clinicId) {
            this.loadReviews();
        }
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['clinicId'] && this.clinicId) {
            this.loadReviews();
        }
    }

    loadReviews(): void {
        if (!this.clinicId) return;

        this.loading = true;
        this.clinicsService.getClinicReviews(this.clinicId).subscribe({
            next: (response) => {
                if (response.success) {
                    this.reviews = response.data;
                    this.calculateStats();
                }
                this.loading = false;
            },
            error: (error) => {
                console.error('Error al cargar reseñas:', error);
                this.loading = false;
            }
        });
    }

    toggleReviews(): void {
        this.showReviews = !this.showReviews;
        if (this.showReviews && this.reviews.length === 0) {
            this.loadReviews();
        }
    }

    private calculateStats(): void {
        this.totalReviews = this.reviews.length;
        if (this.totalReviews > 0) {
            const sum = this.reviews.reduce((acc, review) => acc + review.rating, 0);
            this.averageRating = Math.round((sum / this.totalReviews) * 10) / 10;
        } else {
            this.averageRating = 0;
        }
    }

    getStarsArray(): number[] {
        return Array(5).fill(0).map((_, i) => i + 1);
    }

    getStarClass(star: number, rating: number): string {
        if (star <= rating) return 'star active';
        return 'star';
    }

    formatDate(dateString: string): string {
        const date = new Date(dateString);
        return date.toLocaleDateString('es-CO', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }

    getRatingColor(rating: number): string {
        if (rating >= 4) return '#28a745';
        if (rating >= 3) return '#ffc107';
        return '#dc3545';
    }
}
