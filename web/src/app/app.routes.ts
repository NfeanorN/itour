import { Routes } from '@angular/router';
import { Home } from './pages/home';
import { VisaPage } from './pages/visa';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'visa', component: VisaPage },
  { path: '**', redirectTo: '' },
];
