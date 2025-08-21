import React, { useState, useEffect } from 'react';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
import './App.css';

function App() {
  const [isListening, setIsListening] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [savedTexts, setSavedTexts] = useState([]);
  
  const {
    transcript,
    resetTranscript,
    browserSupportsSpeechRecognition
  } = useSpeechRecognition();

  // Check online status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Check browser support
  if (!browserSupportsSpeechRecognition) {
    return (
      <div className="App">
        <header className="App-header">
          <h1>Voice to Text</h1>
          <p>Your browser doesn't support speech recognition.</p>
          <p>Please use Chrome or Edge for best results on Raspberry Pi.</p>
        </header>
      </div>
    );
  }

  const startListening = () => {
    setIsListening(true);
    SpeechRecognition.startListening({ continuous: true });
  };

  const stopListening = () => {
    setIsListening(false);
    SpeechRecognition.stopListening();
  };

  const handleSaveText = async () => {
    if (!transcript.trim()) return;
    
    try {
      const response = await fetch('/api/save-text', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: transcript }),
      });
      
      if (response.ok) {
        setSavedTexts([...savedTexts, transcript]);
        resetTranscript();
      }
    } catch (error) {
      // If offline, save to localStorage
      const offlineTexts = JSON.parse(localStorage.getItem('offlineTexts') || '[]');
      offlineTexts.push(transcript);
      localStorage.setItem('offlineTexts', JSON.stringify(offlineTexts));
      
      setSavedTexts([...savedTexts, transcript]);
      resetTranscript();
    }
  };

  const handleClear = () => {
    resetTranscript();
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>Offline Voice to Text</h1>
        <p>Status: {isOnline ? 'Online' : 'Offline'}</p>
        
        <div className="controls">
          <button 
            onClick={isListening ? stopListening : startListening}
            className={isListening ? 'listening' : ''}
          >
            {isListening ? 'Stop Listening' : 'Start Listening'}
          </button>
          
          <button onClick={handleSaveText} disabled={!transcript}>
            Save Text
          </button>
          
          <button onClick={handleClear} disabled={!transcript}>
            Clear
          </button>
        </div>
        
        <div className="transcript">
          <h2>Transcript</h2>
          <p>{transcript}</p>
        </div>
        
        <div className="saved-texts">
          <h2>Saved Texts</h2>
          <ul>
            {savedTexts.map((text, index) => (
              <li key={index}>{text}</li>
            ))}
          </ul>
        </div>
      </header>
    </div>
  );
}

export default App;