import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { resetBrowserToFirstUse } from './app/core/interceptors/demo-fallback.interceptor';

resetBrowserToFirstUse();

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));
