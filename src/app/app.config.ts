import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { ApiConfigService } from './core/services/api-config.service';
import { authInterceptor } from './core/services/auth.interceptor';
import { AuthService } from './core/services/auth.service';
import { DataService } from './core/services/data.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideAppInitializer(() => {
      const api = inject(ApiConfigService);
      const auth = inject(AuthService);
      const data = inject(DataService);
      return (async () => {
        await api.load();
        await auth.initialize();
        if (!auth.user() || auth.user()?.mustChangePassword) return;

        try {
          await data.load();
        } catch (error) {
          auth.logout();
          auth.connectionError.set(error instanceof Error ? error.message : 'Could not load society data.');
        }
      })();
    }),
  ],
};
