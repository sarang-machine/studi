import { useState, useEffect } from 'react';

export function useTypewriter(text: string, speed = 45) {
  const [displayed, setDisplayed] = useState('');

  useEffect(() => {
    setDisplayed('');
    if (!text) return;

    let currentIndex = 0;
    const timer = setInterval(() => {
      currentIndex++;
      setDisplayed(text.slice(0, currentIndex));
      if (currentIndex >= text.length) clearInterval(timer);
    }, speed);

    return () => clearInterval(timer);
  }, [text, speed]);

  const isDone = displayed.length === text.length;   

  return { displayed, isDone };                       
}