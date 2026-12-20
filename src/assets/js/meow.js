// Starts the frontend and initializes all modules

import './translations.js';
import './modules/title-bar.js';
import './modules/theme.js';
import './modules/context-menu.js';
import './modules/updater.js';
import './modules/battery.js';
import { initNavigation } from './app.js';
import { renderIcons } from './icons.js';
import { initMaximize } from './modules/maximize.js';
import { initMode } from './modules/mode.js';
import { loadSystemInfo } from './modules/overview.js';
import { initPrivacy } from './modules/privacy.js';
import { setRadius } from './modules/radius.js';
import { initVisibility } from './modules/visibility.js';
import { initResetButtons } from './modules/reset.js';
import { loadRenamedTabs } from './modules/sidebar.js';
import { checkForUpdates } from './modules/updater.js';

initNavigation();
initVisibility();
setRadius();
initMode();
initPrivacy();
initMaximize();
initResetButtons();
loadRenamedTabs();
renderIcons();
checkForUpdates();
loadSystemInfo();
