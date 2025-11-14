import React, { useState, useRef, useCallback, useEffect } from 'react';
import { summarizeText } from '../services/geminiService';
import { MicIcon, StopCircleIcon, CopyIcon } from './icons';

// Add SpeechRecognition to window type to avoid TypeScript errors
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

const VoiceNoteSection: React.FC = () => {
    const [isRecording, setIsRecording] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [summary, setSummary] = useState('');
    const [error, setError] = useState('');
    const [copySuccess, setCopySuccess] = useState('');

    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const transcriptRef = useRef<string>('');
    const recognitionRef = useRef<any | null>(null);

    // This function is now responsible for getting real transcripts and summarizing them
    const processAudio = useCallback(async () => {
        const transcript = transcriptRef.current;

        if (!transcript.trim()) {
            setError("No speech was detected. Please try recording again.");
            setIsLoading(false);
            return;
        }

        try {
            const result = await summarizeText(transcript);
            setSummary(result);
        } catch (err) {
            if (err instanceof Error) {
                 setError(err.message);
            } else {
                 setError("An unknown error occurred during summarization.");
            }
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Setup Speech Recognition on component mount
    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            setError("Speech Recognition is not supported by this browser.");
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = false; // We only want final results
        recognition.lang = 'en-US';

        recognition.onresult = (event: any) => {
            let newTranscript = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                    newTranscript += event.results[i][0].transcript + ' ';
                }
            }
            transcriptRef.current += newTranscript;
        };

        recognition.onerror = (event: any) => {
            console.error("Speech recognition error:", event.error);
            setError(`Speech recognition error: ${event.error}.`);
        };
        
        recognitionRef.current = recognition;
    }, []);


    const handleCopy = () => {
        navigator.clipboard.writeText(summary.replace(/(\*\*|__)(.*?)\1/g, '$2').replace(/### (.*)/g, '$1\n').replace(/[\*-] /g, ''));
        setCopySuccess('Copied!');
        setTimeout(() => setCopySuccess(''), 2000);
    };

    const startRecording = async () => {
        setError('');
        setSummary('');
        transcriptRef.current = '';
        audioChunksRef.current = [];

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaStreamRef.current = stream;
            
            mediaRecorderRef.current = new MediaRecorder(stream);
            mediaRecorderRef.current.ondataavailable = (event) => {
                audioChunksRef.current.push(event.data);
            };
            mediaRecorderRef.current.onstop = processAudio; // processAudio is called when recording stops
            
            mediaRecorderRef.current.start();
            recognitionRef.current?.start();
            setIsRecording(true);
        } catch (err) {
            console.error("Error accessing microphone:", err);
            setError("Could not access microphone. Please check permissions.");
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            recognitionRef.current?.stop();
            mediaStreamRef.current?.getTracks().forEach(track => track.stop());
            setIsRecording(false);
            setIsLoading(true);
        }
    };

    const renderMarkdown = (text: string) => {
        const html = text
            .replace(/\*\*(.*?)\*\*/g, '<strong class="text-blue-600">$1</strong>')
            .replace(/__(.*?)__/g, '<strong class="text-blue-600">$1</strong>')
            .replace(/### (.*)/g, '<h3 class="text-lg font-semibold mt-4 mb-2">$1</h3>')
            .replace(/[\*-] (.*)/g, '<li class="ml-5 list-disc">$1</li>');
        return <div dangerouslySetInnerHTML={{ __html: html }} />;
    };


    return (
        <div className="space-y-4 flex flex-col">
            <p className="text-sm text-slate-500">Record a client conversation and get an instant summary with action items.</p>
            <div className="flex-grow flex flex-col min-h-[200px]">
                {!isRecording && !isLoading && !summary && (
                    <div className="flex-grow flex items-center justify-center">
                        <button
                            onClick={startRecording}
                            className="flex items-center justify-center gap-3 px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg shadow-lg hover:bg-blue-700 transition-all duration-200 transform hover:scale-105"
                        >
                            <MicIcon className="h-6 w-6" />
                            Start Recording
                        </button>
                    </div>
                )}
                {isRecording && (
                     <div className="flex-grow flex items-center justify-center">
                        <button
                            onClick={stopRecording}
                            className="flex items-center justify-center gap-3 px-6 py-3 bg-red-600 text-white font-semibold rounded-lg shadow-lg hover:bg-red-700 transition-all duration-200 animate-pulse"
                        >
                            <StopCircleIcon className="h-6 w-6" />
                            Stop Recording
                        </button>
                    </div>
                )}
                {isLoading && (
                    <div className="flex-grow flex items-center justify-center text-center text-slate-500">
                        <div role="status">
                            <svg aria-hidden="true" className="inline w-8 h-8 text-slate-200 animate-spin fill-blue-600" viewBox="0 0 100 101" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z" fill="currentColor"/>
                                <path d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0492C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z" fill="currentFill"/>
                            </svg>
                            <span className="sr-only">Loading...</span>
                        </div>
                        <p className="ml-4">Analyzing conversation... Please wait.</p>
                    </div>
                )}
                {error && <div className="flex-grow flex items-center justify-center text-red-700 bg-red-100 p-4 rounded-lg">{error}</div>}
                {summary && (
                    <div className="flex-grow bg-slate-100 p-4 rounded-lg space-y-3 relative overflow-auto">
                        <div className="absolute top-2 right-2">
                             <button onClick={handleCopy} className="p-2 rounded-md bg-slate-200 hover:bg-slate-300 transition-colors text-slate-600">
                                {copySuccess ? <span className="text-xs text-green-500">{copySuccess}</span> : <CopyIcon className="h-5 w-5" />}
                            </button>
                        </div>
                        <div className="prose prose-sm text-slate-700 max-w-none">
                            {renderMarkdown(summary)}
                        </div>
                    </div>
                )}
            </div>
            {(summary || error) && (
                 <button 
                    onClick={startRecording} 
                    className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-2 bg-slate-600 text-white font-semibold rounded-lg hover:bg-slate-700 transition-colors">
                    <MicIcon className="h-5 w-5" />
                    Record Another Note
                </button>
            )}
        </div>
    );
};

export default VoiceNoteSection;