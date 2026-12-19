import { Routes } from '@angular/router';
import { adminGuard } from './core/guards/admin.guard';
import { authGuard } from './core/guards/auth.guard';
import { memberGuard } from './core/guards/member.guard';
import { LoginComponent } from './features/login/login';
import { DashboardComponent } from './features/dashboard/dashboard';
import { DirectoryComponent } from './features/directory/directory';
import { AdminComponent } from './features/admin/admin';
import { ChangePasswordComponent } from './features/change-password/change-password';
import { MemberHomeComponent } from './features/member-home/member-home';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'login', component: LoginComponent },
  { path: 'change-password', component: ChangePasswordComponent, canActivate: [authGuard] },
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
  { path: 'my-home', component: MemberHomeComponent, canActivate: [authGuard, memberGuard] },
  { path: 'directory', component: DirectoryComponent, canActivate: [authGuard] },
  { path: 'admin', component: AdminComponent, canActivate: [authGuard, adminGuard] },
  { path: '**', redirectTo: 'dashboard' },
];
