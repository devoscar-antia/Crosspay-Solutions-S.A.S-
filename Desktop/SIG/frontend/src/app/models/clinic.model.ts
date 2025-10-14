export interface Clinic {
    id: number;
    nombre: string;
    direccion: string;
    localidad: string;
    telefono?: string;
    email?: string;
    horario?: string;
    servicios?: string[];
    geometry?: any;
    longitude: number;
    latitude: number;
    distance?: number;
}

export interface ClinicResponse {
    success: boolean;
    count: number;
    data: Clinic[];
}

export interface LocalidadStats {
    localidad: string;
    total_consultorios: number;
    centroid?: any;
}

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

export interface ReviewResponse {
    success: boolean;
    data: Review[];
}

export interface ReviewStats {
    clinic_id: number;
    average_rating: number;
    total_reviews: number;
}

