import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { AppComponent } from './app.component';
import { MapComponent } from './components/map/map.component';
import { SidebarComponent } from './components/sidebar/sidebar.component';
import { ClinicCardComponent } from './components/clinic-card/clinic-card.component';
// ClinicFormComponent es standalone, se importa directamente donde se usa
import { FiltersComponent } from './components/filters/filters.component';
import { StatsComponent } from './components/stats/stats.component';
import { ReviewFormComponent } from './components/review-form/review-form.component';
import { ReviewsListComponent } from './components/reviews-list/reviews-list.component';
import { NotificationComponent } from './components/notification/notification.component';
import { NotificationContainerComponent } from './components/notification-container/notification-container.component';

import { ClinicsService } from './services/clinics.service';
import { NotificationService } from './services/notification.service';

@NgModule({
    declarations: [
        AppComponent,
        MapComponent,
        SidebarComponent,
        ClinicCardComponent,
        FiltersComponent,
        StatsComponent,
        ReviewFormComponent,
        ReviewsListComponent,
        NotificationComponent,
        NotificationContainerComponent
    ],
    imports: [
        BrowserModule,
        HttpClientModule,
        FormsModule,
        ReactiveFormsModule
    ],
    providers: [ClinicsService, NotificationService],
    bootstrap: [AppComponent]
})
export class AppModule { }

