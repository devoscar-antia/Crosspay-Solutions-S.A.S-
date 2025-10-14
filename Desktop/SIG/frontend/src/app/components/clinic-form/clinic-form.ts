import { Component, OnInit, Output, EventEmitter, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ClinicsService } from '../../services/clinics.service';
import { NotificationService } from '../../services/notification.service';
import { Clinic } from '../../models/clinic.model';

@Component({
  selector: 'app-clinic-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './clinic-form.html',
  styleUrl: './clinic-form.css'
})
export class ClinicFormComponent implements OnInit {
  @Input() clinic: Clinic | null = null; // Para modo edición
  @Output() closeForm = new EventEmitter<void>();
  @Output() clinicSaved = new EventEmitter<any>();

  clinicForm!: FormGroup;
  isEditMode = false;
  isSubmitting = false;
  errorMessage = '';
  successMessage = '';

  localidades = [
    'Antonio Nariño',
    'Barrios Unidos',
    'Bosa',
    'Candelaria',
    'Chapinero',
    'Ciudad Bolívar',
    'Engativá',
    'Fontibón',
    'Kennedy',
    'Los Mártires',
    'Puente Aranda',
    'Rafael Uribe Uribe',
    'San Cristóbal',
    'Santa Fe',
    'Suba',
    'Sumapaz',
    'Teusaquillo',
    'Tunjuelito',
    'Usaquén',
    'Usme'
  ];

  clases = [
    { value: 'Privada', label: 'Privada' },
    { value: 'Pública', label: 'Pública' }
  ];

  constructor(
    private fb: FormBuilder,
    private clinicsService: ClinicsService,
    private notificationService: NotificationService
  ) { }

  ngOnInit(): void {
    this.initForm();

    if (this.clinic) {
      this.isEditMode = true;
      this.populateForm();
    }
  }

  initForm(): void {
    this.clinicForm = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(3)]],
      direccion: ['', [Validators.required]],
      telefono: [''],
      email: ['', [Validators.email]],
      clase: ['Privada', [Validators.required]],
      localidad: ['', [Validators.required]],
      codigo_localidad: [''],
      codigo_upz: [''],
      tipo_prestador: [''],
      servicio: ['Pediatría'],
      longitude: ['', [Validators.required]],
      latitude: ['', [Validators.required]]
    });
  }

  populateForm(): void {
    if (this.clinic) {
      this.clinicForm.patchValue({
        nombre: this.clinic.nombre,
        direccion: this.clinic.direccion,
        telefono: this.clinic.telefono,
        email: this.clinic.email,
        clase: this.clinic.clase || 'Privada',
        localidad: this.clinic.localidad,
        codigo_localidad: this.clinic.codigo_localidad,
        codigo_upz: this.clinic.codigo_upz,
        tipo_prestador: this.clinic.tipo_prestador,
        servicio: this.clinic.servicio || 'Pediatría',
        longitude: this.clinic.longitude,
        latitude: this.clinic.latitude
      });
    }
  }

  onSubmit(): void {
    if (this.clinicForm.invalid) {
      this.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = '';
    this.successMessage = '';

    const formData = this.clinicForm.value;

    const operation = this.isEditMode
      ? this.clinicsService.updateClinic(this.clinic!.id, formData)
      : this.clinicsService.createClinic(formData);

    operation.subscribe({
      next: (response) => {
        if (response.success) {
          this.successMessage = this.isEditMode
            ? 'Consultorio actualizado exitosamente'
            : 'Consultorio creado exitosamente';

          this.clinicSaved.emit(response.data);

          setTimeout(() => {
            this.onClose();
          }, 1500);
        }
      },
      error: (error) => {
        this.errorMessage = error.error?.error || 'Error al guardar el consultorio';
        this.isSubmitting = false;
      },
      complete: () => {
        this.isSubmitting = false;
      }
    });
  }

  markAllAsTouched(): void {
    Object.keys(this.clinicForm.controls).forEach(key => {
      this.clinicForm.get(key)?.markAsTouched();
    });
  }

  onClose(): void {
    this.closeForm.emit();
  }

  // Helpers para validación en template
  isFieldInvalid(fieldName: string): boolean {
    const field = this.clinicForm.get(fieldName);
    return !!(field && field.invalid && field.touched);
  }

  getFieldError(fieldName: string): string {
    const field = this.clinicForm.get(fieldName);

    if (field?.errors) {
      if (field.errors['required']) return 'Este campo es obligatorio';
      if (field.errors['minlength']) return `Mínimo ${field.errors['minlength'].requiredLength} caracteres`;
      if (field.errors['email']) return 'Email inválido';
    }

    return '';
  }

  // Método para obtener ubicación del usuario
  getCurrentLocation(): void {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          this.clinicForm.patchValue({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        },
        (error) => {
          console.error('Error al obtener ubicación:', error);
          this.notificationService.warning(
            'Ubicación no disponible',
            'No se pudo obtener tu ubicación automáticamente. Por favor ingresa las coordenadas manualmente.',
            5000
          );
        }
      );
    } else {
      this.notificationService.warning(
        'Geolocalización no soportada',
        'Tu navegador no soporta geolocalización. Por favor ingresa las coordenadas manualmente.',
        5000
      );
    }
  }
}
