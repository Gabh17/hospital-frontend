import { Routes } from '@angular/router';
import { DoctoresComponent } from './components/doctores/doctores';
import { PacientesComponent } from './components/pacientes/pacientes';
import { CitasComponent } from './components/citas/citas';


export const routes: Routes = [
    { path: '', redirectTo: 'citas', pathMatch: 'full' },
    { path: 'doctores', component: DoctoresComponent },
    { path: 'pacientes', component: PacientesComponent },
    { path: 'citas', component: CitasComponent },
    { path: '**', redirectTo: 'citas' }
];
