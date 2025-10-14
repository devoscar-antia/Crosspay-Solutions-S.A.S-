import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Clinic, ClinicResponse, LocalidadStats, Review, ReviewResponse, ReviewStats } from '../models/clinic.model';

@Injectable({
    providedIn: 'root'
})
export class ClinicsService {
    private apiUrl = 'http://localhost:3000/api';

    // Observable para comunicar entre componentes
    private selectedClinicSubject = new BehaviorSubject<Clinic | null>(null);
    public selectedClinic$ = this.selectedClinicSubject.asObservable();

    private clinicsSubject = new BehaviorSubject<Clinic[]>([]);
    public clinics$ = this.clinicsSubject.asObservable();

    constructor(private http: HttpClient) { }

    // Obtener todos los consultorios con filtros opcionales
    getClinics(filters?: { localidad?: string; search?: string }): Observable<ClinicResponse> {
        let params = new HttpParams();

        if (filters?.localidad) {
            params = params.set('localidad', filters.localidad);
        }

        if (filters?.search) {
            params = params.set('search', filters.search);
        }

        return this.http.get<ClinicResponse>(`${this.apiUrl}/clinics`, { params }).pipe(
            tap(response => {
                if (response.success) {
                    this.clinicsSubject.next(response.data);
                }
            })
        );
    }

    // Obtener consultorio por ID
    getClinicById(id: number): Observable<any> {
        return this.http.get(`${this.apiUrl}/clinics/${id}`);
    }

    // Obtener consultorios cercanos a una ubicación
    getNearby(lng: number, lat: number, radius: number = 2000): Observable<ClinicResponse> {
        let params = new HttpParams().set('radius', radius.toString());
        return this.http.get<ClinicResponse>(`${this.apiUrl}/clinics/nearby/${lng}/${lat}`, { params });
    }

    // Obtener estadísticas por localidad
    getStatsByLocalidad(): Observable<{ success: boolean; data: LocalidadStats[] }> {
        return this.http.get<{ success: boolean; data: LocalidadStats[] }>(`${this.apiUrl}/clinics/stats/by-localidad`);
    }

    // Health check
    healthCheck(): Observable<any> {
        return this.http.get(`${this.apiUrl}/health`);
    }

    // Seleccionar una clínica
    selectClinic(clinic: Clinic | null): void {
        this.selectedClinicSubject.next(clinic);
    }

    // Obtener clínica seleccionada actual
    getSelectedClinic(): Clinic | null {
        return this.selectedClinicSubject.value;
    }

    // ==================== CRUD OPERATIONS ====================

    // Crear nuevo consultorio
    createClinic(clinicData: any): Observable<any> {
        return this.http.post(`${this.apiUrl}/clinics`, clinicData).pipe(
            tap((response: any) => {
                if (response.success) {
                    // Recargar lista de consultorios
                    this.getClinics().subscribe();
                }
            })
        );
    }

    // Actualizar consultorio existente
    updateClinic(id: number, clinicData: any): Observable<any> {
        return this.http.put(`${this.apiUrl}/clinics/${id}`, clinicData).pipe(
            tap((response: any) => {
                if (response.success) {
                    // Recargar lista de consultorios
                    this.getClinics().subscribe();
                }
            })
        );
    }

    // Eliminar consultorio
    deleteClinic(id: number): Observable<any> {
        return this.http.delete(`${this.apiUrl}/clinics/${id}`).pipe(
            tap((response: any) => {
                if (response.success) {
                    // Recargar lista de consultorios
                    this.getClinics().subscribe();
                }
            })
        );
    }

    // ==================== REVIEWS ====================

    // Obtener reviews de un consultorio
    getClinicReviews(clinicId: number): Observable<any> {
        return this.http.get(`${this.apiUrl}/reviews/clinic/${clinicId}`);
    }

    // Obtener estadísticas de reviews
    getReviewStats(clinicId: number): Observable<any> {
        return this.http.get(`${this.apiUrl}/reviews/stats/${clinicId}`);
    }

    // Crear nueva review
    createReview(reviewData: any): Observable<any> {
        return this.http.post(`${this.apiUrl}/reviews`, reviewData);
    }

    // Actualizar review
    updateReview(id: number, reviewData: any): Observable<any> {
        return this.http.put(`${this.apiUrl}/reviews/${id}`, reviewData);
    }

    // Eliminar review
    deleteReview(id: number): Observable<any> {
        return this.http.delete(`${this.apiUrl}/reviews/${id}`);
    }
}

