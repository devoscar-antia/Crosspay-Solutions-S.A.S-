import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface Notification {
    id: string;
    type: 'success' | 'error' | 'info' | 'warning';
    title: string;
    message: string;
    duration?: number;
}

@Injectable({
    providedIn: 'root'
})
export class NotificationService {
    private notifications = new BehaviorSubject<Notification[]>([]);
    public notifications$ = this.notifications.asObservable();

    private generateId(): string {
        return 'notification-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    }

    show(notification: Omit<Notification, 'id'>): string {
        const id = this.generateId();
        const newNotification: Notification = {
            id,
            duration: 5000, // 5 segundos por defecto
            ...notification
        };

        const currentNotifications = this.notifications.value;
        this.notifications.next([...currentNotifications, newNotification]);

        return id;
    }

    success(title: string, message: string, duration?: number): string {
        return this.show({
            type: 'success',
            title,
            message,
            duration
        });
    }

    error(title: string, message: string, duration?: number): string {
        return this.show({
            type: 'error',
            title,
            message,
            duration: duration || 8000 // Errores se muestran más tiempo
        });
    }

    warning(title: string, message: string, duration?: number): string {
        return this.show({
            type: 'warning',
            title,
            message,
            duration
        });
    }

    info(title: string, message: string, duration?: number): string {
        return this.show({
            type: 'info',
            title,
            message,
            duration
        });
    }

    remove(id: string): void {
        const currentNotifications = this.notifications.value;
        this.notifications.next(currentNotifications.filter(n => n.id !== id));
    }

    clear(): void {
        this.notifications.next([]);
    }
}
