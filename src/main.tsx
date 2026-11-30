import {createRoot} from 'react-dom/client';
import {initAnalytics} from './analytics';
import App from './App.tsx';
import './index.css';

initAnalytics();

createRoot(document.getElementById('root')!).render(<App />);
