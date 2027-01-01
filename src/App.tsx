import { useEffect, useState } from 'react';
import Home from './pages/Home.tsx';
import Stopwatch from './pages/Stopwatch.tsx';
import Engine from './pages/Engine.tsx';

function getRoute(): string {
  const path = window.location.pathname;
  if (path === '/stopwatch') return '/stopwatch';
  if (path === '/engine') return '/engine';
  return '/';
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

  if (route === '/engine') {
    return <Engine onBack={() => navigate('/')} />;
  }

  return (
    <Home
      onOpenStopwatch={() => navigate('/stopwatch')}
      onOpenEngine={() => navigate('/engine')}
    />
  );
}
