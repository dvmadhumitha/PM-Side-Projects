// Entry point: the original styles, the Immersione layer on top, then the app.
import { Fragment, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/app.css';
import './styles/immersione.css';
import './styles/screens.css';
import './styles/screens-reading.css';
import './styles/screens-writing-speaking.css';
import './styles/screens-grammar-words.css';
import './styles/legacy-polish.css';
import './styles/screens-exams.css';
import './styles/translate.css';
import './styles/welcome.css';
import './styles/home.css';
import './styles/celebrate.css';
import './styles/timer.css';
import './styles/orale.css';
import './styles/picker.css';
import './styles/visivo.css';
import './styles/carte.css';
import './styles/round6.css';
import './styles/grammatica.css';
import './styles/vita.css';
import './styles/progress.css';
import './styles/parole.css';
import './styles/guide.css';
import './styles/costruisci.css';
import './styles/lessons.css';
import { startDayClock } from './shell/daily.js';

startDayClock();
import App from './shell/App.jsx';
import Intro from './shell/Intro.jsx';
import './shell/translate.js'; // press and hold any text to see it in English

// iPhone and iPad: Safari zooms the whole page in when a text box with type
// smaller than 16 px gets focus, and it stays zoomed. maximum-scale=1 stops that
// zoom; Safari still lets people pinch to zoom.
const isAppleTouch = /iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const viewport = document.querySelector('meta[name="viewport"]');
if (isAppleTouch && viewport && !viewport.content.includes('maximum-scale')) {
  viewport.setAttribute('content', `${viewport.content}, maximum-scale=1`);
}

// The intro sits over the app while it starts, then leaves it in place.
createRoot(document.getElementById('root')).render(createElement(Fragment, null, createElement(App), createElement(Intro)));
