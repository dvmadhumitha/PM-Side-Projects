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
import App from './shell/App.jsx';
import Intro from './shell/Intro.jsx';

// The intro sits over the app while it starts, then leaves it in place.
createRoot(document.getElementById('root')).render(createElement(Fragment, null, createElement(App), createElement(Intro)));
