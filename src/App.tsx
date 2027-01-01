import { useEffect, useState } from 'react';
import Home from './pages/Home.tsx';
import Stopwatch from './pages/Stopwatch.tsx';

function getRoute(): string {
  return window.location.pathname === '/stopwatch' ? '/stopwatch' : '/';
}

export default function App() {
  const [route, setRoute] = useState<string>(getRoute);

  useEffect(() => {
    const onPopState = () => setRoute(getRoute());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(path);
  };

  if (route === '/stopwatch') {
    return <Stopwatch onBack={() => navigate('/')} />;
  }

  return <Home onOpenStopwatch={() => navigate('/stopwatch')} />;
}
