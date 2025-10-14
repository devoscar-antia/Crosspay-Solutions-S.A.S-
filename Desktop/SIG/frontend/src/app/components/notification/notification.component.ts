import { Component, Input, OnInit, OnDestroy } from '@angular/core';
import { Notification } from '../../services/notification.service';

@Component({
    selector: 'app-notification',
    templateUrl: './notification.component.html',
    styleUrls: ['./notification.component.css']
})
export class NotificationComponent implements OnInit, OnDestroy {
    @Input() notification!: Notification;

    private timeoutId?: number;

    ngOnInit(): void {
        if (this.notification.duration && this.notification.duration > 0) {
            this.timeoutId = window.setTimeout(() => {
                this.close();
            }, this.notification.duration);
        }
    }

    ngOnDestroy(): void {
        if (this.timeoutId) {
            clearTimeout(this.timeoutId);
        }
    }

    close(): void {
        const element = document.getElementById(this.notification.id);
        if (element) {
            element.style.animation = 'slideOut 0.3s ease-in-out';
            setTimeout(() => {
                element.remove();
            }, 300);
        }
    }

    getIcon(): string {
        switch (this.notification.type) {
            case 'success': return '✅';
            case 'error': return '❌';
            case 'warning': return '⚠️';
            case 'info': return 'ℹ️';
            default: return 'ℹ️';
        }
    }

    getTypeClass(): string {
        return `notification-${this.notification.type}`;
    }
}
