import { Injectable } from '@angular/core';

interface RuntimeConfig {
  apiBaseUrl?: string;
}

@Injectable({ providedIn: 'root' })
export class ApiConfigService {
  private baseUrl = '';

  async load(): Promise<void> {
    const response = await fetch('/app-config.json', { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`Could not load app-config.json (${response.status}).`);
    }

    const config = (await response.json()) as RuntimeConfig;
    const baseUrl = config.apiBaseUrl?.trim() ?? '';
    if (baseUrl) {
      let url: URL;
      try {
        url = new URL(baseUrl);
      } catch {
        throw new Error('apiBaseUrl must be an HTTP(S) origin.');
      }
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
          url.pathname !== '/' || url.search || url.hash) {
        throw new Error('apiBaseUrl must be an HTTP(S) origin without a path or credentials.');
      }
      this.baseUrl = url.origin;
      return;
    }
    this.baseUrl = '';
  }

  apiUrl(path: string): string {
    const suffix = path.replace(/^\/+/, '');
    return `${this.baseUrl}/api/${suffix}`;
  }
}
