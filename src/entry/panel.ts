import '../styles/app.css';
import { sanitize } from '../core/persistence/config';
import { platform, windowBus } from '../platform/platform';
import { mountPanel } from '../ui/panel';
void platform.load('config').then((c) => { window.__clawd = mountPanel(document.getElementById('app')!, windowBus(), sanitize(c)); });
