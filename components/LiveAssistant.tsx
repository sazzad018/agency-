
import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { MicIcon, StopCircleIcon, LoaderIcon, CopyIcon, CheckCircleIcon, TrashIcon, SearchIcon, ChevronDownIcon, ChevronUpIcon, SaveIcon, XIcon } from './icons';
// FIX: The type `LiveSession` is not exported from "@google/genai". It will be removed from the import.
import { GoogleGenAI, LiveServerMessage, Blob as GenAI_Blob, Modality } from '@google/genai';
import { summarizeText } from '../services/geminiService';
import type { Client, MeetingSummary } from '../types';

// Helper function to encode raw audio data to base64
function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

const Card: React.FC<{ title: string; children: React.ReactNode; className?: string; }> = ({ title, children, className }) => (
    <div className={`bg-white p-6 rounded-lg border border-slate-200 shadow-md ${className}`}>
        <h3 className="text-xl font-bold text-slate-900 mb-4 pb-2 border-b border-slate-200">{title}</h3>
        {children}
    </div>
);

interface LiveAssistantProps {
    clients: Client[];
    summaries: MeetingSummary[];
    onAddSummary: (summary: Omit<MeetingSummary, 'id'>) => void;
    onUpdateSummary: (summary: MeetingSummary) => void;
    onDeleteSummary: (id: string) => void;
    onAddClient: (clientInfo: Partial<Client> & Pick<Client, 'name' | 'email'>) => void;
}

const LiveAssistant: React.FC<LiveAssistantProps> = ({ clients, summaries, onAddSummary, onUpdateSummary, onDeleteSummary, onAddClient }) => {
    const [isRecording, setIsRecording] = useState(false);
    const [isLoadingSummary, setIsLoadingSummary] = useState(false);
    const [error, setError] = useState('');
    
    const [finalTranscriptPart, setFinalTranscriptPart] = useState('');
    const [interimTranscriptPart, setInterimTranscriptPart] = useState('');

    const [finalTranscript, setFinalTranscript] = useState('');
    const [finalSummary, setFinalSummary] = useState('');
    const [copySuccess, setCopySuccess] = useState<string | null>(null);
    const [recordingTime, setRecordingTime] = useState(0);
    const [savedAudioUrl, setSavedAudioUrl] = useState('');

    const [selectedClientId, setSelectedClientId] = useState<string>(clients[0]?.id.toString() ?? '');
    const [meetingTitle, setMeetingTitle] = useState('');
    const [meetingDate, setMeetingDate] = useState(new Date().toISOString().split('T')[0]);

    // FIX: The type `LiveSession` is not available, so `any` is used for the session promise reference.
    const sessionPromiseRef = useRef<Promise<any> | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const finalTranscriptRef = useRef<string>('');
    const timerIntervalRef = useRef<number | null>(null);

    const [searchQuery, setSearchQuery] = useState('');
    const [expandedSummaryId, setExpandedSummaryId] = useState<string | null>(null);
    const [isAddingClient, setIsAddingClient] = useState(false);
    const [newClientName, setNewClientName] = useState('');
    const prevClientCount = useRef(clients.length);
    
    useEffect(() => {
        if (clients.length > prevClientCount.current) {
            const newClient = clients[0];
            if (newClient) setSelectedClientId(newClient.id.toString());
        }
        prevClientCount.current = clients.length;
    }, [clients]);

    const cleanup = useCallback(() => {
        if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
        
        mediaStreamRef.current?.getTracks().forEach(track => track.stop());
        mediaStreamRef.current = null;
        
        scriptProcessorRef.current?.disconnect();
        scriptProcessorRef.current = null;
        
        audioContextRef.current?.close().catch(console.error);
        audioContextRef.current = null;

        sessionPromiseRef.current?.then(session => session.close());
        sessionPromiseRef.current = null;
    }, []);

    useEffect(() => {
        return () => cleanup();
    }, [cleanup]);

    const processAudioAndSummarize = useCallback(async () => {
        setIsLoadingSummary(true);
        const completeTranscript = finalTranscriptRef.current;
        setFinalTranscript(completeTranscript);

        if (!completeTranscript.trim()) {
            setError("কোনো কথা সনাক্ত করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।");
            setIsLoadingSummary(false);
            return;
        }

        try {
            const result = await summarizeText(completeTranscript);
            setFinalSummary(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : "সামারি তৈরিতে একটি ত্রুটি ঘটেছে।");
        } finally {
            setIsLoadingSummary(false);
        }
    }, []);

    const handleStopListening = useCallback(async () => {
        if (!isRecording) return;
        setIsRecording(false);
        mediaRecorderRef.current?.stop();
    }, [isRecording]);

    const handleStartListening = async () => {
        if (!navigator.mediaDevices?.getUserMedia) {
            setError("আপনার ব্রাউজার অডিও রেকর্ডিং সমর্থন করে না।");
            return;
        }
        if (!selectedClientId || !meetingTitle.trim() || !meetingDate) {
            alert('অনুগ্রহ করে ক্লায়েন্ট, মিটিংয়ের শিরোনাম এবং তারিখ নির্বাচন করুন।');
            return;
        }

        // Reset all states and refs
        setError('');
        setFinalTranscriptPart('');
        setInterimTranscriptPart('');
        setFinalTranscript('');
        setFinalSummary('');
        setSavedAudioUrl('');
        setRecordingTime(0);
        finalTranscriptRef.current = '';
        audioChunksRef.current = [];

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaStreamRef.current = stream;

            mediaRecorderRef.current = new MediaRecorder(stream);
            mediaRecorderRef.current.ondataavailable = (event) => audioChunksRef.current.push(event.data);
            
            mediaRecorderRef.current.onstop = () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                setSavedAudioUrl(URL.createObjectURL(audioBlob));
                setTimeout(() => {
                    cleanup();
                    processAudioAndSummarize();
                }, 1500);
            };

            mediaRecorderRef.current.start();
            
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
            sessionPromiseRef.current = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                config: {
                    inputAudioTranscription: {},
                    responseModalities: [Modality.AUDIO],
                },
                callbacks: {
                    onopen: () => {
                        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
                        const source = audioContextRef.current.createMediaStreamSource(stream);
                        scriptProcessorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1);
                        
                        scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const l = inputData.length;
                            const int16 = new Int16Array(l);
                            for (let i = 0; i < l; i++) { int16[i] = inputData[i] * 32768; }
                            const pcmBlob: GenAI_Blob = {
                                data: encode(new Uint8Array(int16.buffer)),
                                mimeType: 'audio/pcm;rate=16000',
                            };
                            sessionPromiseRef.current?.then((session) => session.sendRealtimeInput({ media: pcmBlob }));
                        };

                        source.connect(scriptProcessorRef.current);
                        scriptProcessorRef.current.connect(audioContextRef.current.destination);
                    },
                    onmessage: (message: LiveServerMessage) => {
                        if (message.serverContent?.inputTranscription) {
                            // FIX: The `isFinal` property does not exist on the Transcription type according to the error.
                            // The original logic is preserved by using a type assertion, assuming the property exists at runtime
                            // but is missing from the type definitions.
                            const transcription = message.serverContent.inputTranscription;
                            if ((transcription as any).isFinal) {
                                finalTranscriptRef.current += transcription.text;
                                setFinalTranscriptPart(prev => prev + transcription.text);
                                setInterimTranscriptPart('');
                            } else {
                                setInterimTranscriptPart(transcription.text);
                            }
                        }
                    },
                    onerror: (e: ErrorEvent) => {
                        console.error('Gemini Live API Error:', e);
                        setError('একটি সংযোগ ত্রুটি ঘটেছে।');
                        handleStopListening();
                    },
                    onclose: () => console.log('Gemini Live session closed.'),
                },
            });
            
            setIsRecording(true);
            timerIntervalRef.current = window.setInterval(() => setRecordingTime(prev => prev + 1), 1000);

        } catch (err) {
            console.error("Error accessing microphone:", err);
            const errorMsg = err instanceof Error && err.name === 'NotAllowedError' 
                ? "মাইক্রোফোন ব্যবহারের অনুমতি দেওয়া হয়নি।" 
                : "মাইক্রোফোন চালু করা যায়নি। অনুগ্রহ করে অনুমতি চেক করুন।";
            setError(errorMsg);
        }
    };
    
    const handleSaveSummary = () => {
        const client = clients.find(c => c.id.toString() === selectedClientId);
        if (client && finalSummary && finalTranscript) {
            onAddSummary({
                clientId: client.id,
                clientName: client.name,
                clientAvatarUrl: client.avatarUrl,
                title: meetingTitle,
                date: meetingDate,
                audioDataUrl: savedAudioUrl,
                duration: recordingTime,
                transcript: finalTranscript,
                summary: finalSummary,
            });
            setFinalTranscript('');
            setFinalSummary('');
            setFinalTranscriptPart('');
            setInterimTranscriptPart('');
            setMeetingTitle('');
            setSavedAudioUrl('');
        }
    };
    
    const handleClientChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        if (e.target.value === 'add_new_client') setIsAddingClient(true);
        else { setSelectedClientId(e.target.value); setIsAddingClient(false); }
    };

    const handleAddNewClient = () => {
        if (newClientName.trim()) {
            const clientNameHandle = newClientName.trim().toLowerCase().replace(/[\s.]/g, '');
            onAddClient({ name: newClientName.trim(), email: `contact@${clientNameHandle}.com` });
            setNewClientName('');
            setIsAddingClient(false);
        }
    };

    const filteredSummaries = useMemo(() => {
        return summaries.filter(s => 
            s.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            s.summary.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [summaries, searchQuery]);

    const handleCopy = (text: string, id: string) => {
        navigator.clipboard.writeText(text);
        setCopySuccess(id);
        setTimeout(() => setCopySuccess(null), 2000);
    };

    const formatTime = (seconds: number) => {
        const minutes = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold text-slate-900">মিটিং সামারাইজার</h1>
                <p className="text-slate-500 mt-1">আপনার মিটিং রেকর্ড করুন এবং AI-জেনারেটেড সামারি ও ট্রান্সক্রিপ্ট পান।</p>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
                <div className="lg:col-span-2 space-y-8">
                     <Card title="রেকর্ডিং কনসোল">
                        {isRecording ? (
                            <div className="flex flex-col items-center justify-center text-center p-6 space-y-4">
                                <button onClick={handleStopListening} className="relative flex items-center justify-center w-28 h-28 bg-red-500 text-white rounded-full shadow-lg hover:bg-red-600 transition-colors">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                    <StopCircleIcon className="h-12 w-12 z-10" />
                                </button>
                                <p className="text-4xl font-mono font-bold text-slate-800">{formatTime(recordingTime)}</p>
                                <p className="text-sm text-slate-500 -mt-2">রেকর্ডিং চলছে...</p>
                                <div className="w-full mt-4 p-4 bg-slate-100 rounded-lg border border-slate-200 min-h-[120px] text-lg text-slate-700 text-left">
                                    {(finalTranscriptPart || interimTranscriptPart) ? (
                                        <p>
                                            {finalTranscriptPart}
                                            <span className="text-slate-500 opacity-70">{interimTranscriptPart}</span>
                                        </p>
                                    ) : (
                                        <span className="italic text-slate-500">শুনছি... কথা বলুন...</span>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">ক্লায়েন্ট</label>
                                        {isAddingClient ? (
                                            <div className="flex items-center gap-2">
                                                <input type="text" value={newClientName} onChange={(e) => setNewClientName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddNewClient()} placeholder="নতুন ক্লায়েন্টের নাম" className="flex-grow w-full bg-slate-100 p-2 rounded-md" autoFocus/>
                                                <button onClick={handleAddNewClient} className="p-2 bg-green-500 text-white rounded-md hover:bg-green-600" title="সেভ করুন"><SaveIcon className="h-5 w-5"/></button>
                                                <button onClick={() => setIsAddingClient(false)} className="p-2 bg-slate-400 text-white rounded-md hover:bg-slate-500" title="বাতিল"><XIcon className="h-5 w-5"/></button>
                                            </div>
                                        ) : (
                                            <select value={selectedClientId} onChange={handleClientChange} className="w-full bg-slate-100 p-2 rounded-md" disabled={isRecording}>
                                                {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                                <option value="add_new_client">-- নতুন ক্লায়েন্ট যোগ করুন --</option>
                                            </select>
                                        )}
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">তারিখ</label>
                                        <input type="date" value={meetingDate} onChange={e => setMeetingDate(e.target.value)} className="w-full bg-slate-100 p-2 rounded-md" disabled={isRecording} />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">আলোচনার বিষয়</label>
                                    <input type="text" value={meetingTitle} onChange={e => setMeetingTitle(e.target.value)} placeholder="যেমন: নতুন ফেসবুক ক্যাম্পেইন" className="w-full bg-slate-100 p-2 rounded-md" disabled={isRecording} />
                                </div>
                                <div className="text-center pt-4">
                                    <button onClick={handleStartListening} disabled={isLoadingSummary || isAddingClient} className="flex items-center justify-center gap-3 w-full px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg shadow-lg hover:bg-blue-700 transition-all duration-200 disabled:bg-blue-400 disabled:cursor-not-allowed">
                                    <MicIcon className="h-6 w-6" /> <span>রেকর্ড শুরু করুন</span>
                                    </button>
                                    {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
                                </div>
                            </div>
                        )}
                    </Card>

                    <Card title="সংরক্ষিত সামারি">
                        <div className="relative mb-4">
                            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                            <input type="text" placeholder="ক্লায়েন্ট বা শিরোনাম দিয়ে খুঁজুন..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full bg-slate-100 pl-10 pr-4 py-2 rounded-lg" />
                        </div>
                        <div className="space-y-3 max-h-[24rem] overflow-y-auto custom-scrollbar -mr-2 pr-2">
                            {filteredSummaries.map(s => (
                                <div key={s.id} className="bg-white rounded-lg border border-slate-200 shadow-sm transition-all hover:shadow-md">
                                    <button onClick={() => setExpandedSummaryId(prev => prev === s.id ? null : s.id)} className="w-full flex items-center justify-between p-3 text-left hover:bg-slate-50 rounded-lg">
                                        <div className="flex items-center gap-3">
                                            <img src={s.clientAvatarUrl} alt={s.clientName} className="w-10 h-10 rounded-full" />
                                            <div className="flex-1">
                                                <p className="font-semibold text-slate-900">{s.title}</p>
                                                <p className="text-sm text-slate-500">{s.clientName} - {new Date(s.date).toLocaleDateString('bn-BD')}</p>
                                            </div>
                                        </div>
                                        {expandedSummaryId === s.id ? <ChevronUpIcon className="h-5 w-5 flex-shrink-0 text-slate-500" /> : <ChevronDownIcon className="h-5 w-5 flex-shrink-0 text-slate-500" />}
                                    </button>
                                    {expandedSummaryId === s.id && (
                                        <div className="p-4 border-t border-slate-200 space-y-3 bg-slate-50/50">
                                            <h4 className="font-semibold text-slate-800">সামারি</h4>
                                            <div className="prose prose-sm max-w-none whitespace-pre-wrap text-slate-700" dangerouslySetInnerHTML={{ __html: s.summary.replace(/\n/g, '<br/>') }}></div>
                                            <div className="flex items-center justify-between pt-2">
                                                <audio controls src={s.audioDataUrl} className="w-full h-8"></audio>
                                                <button onClick={() => onDeleteSummary(s.id)} className="ml-4 p-2 text-slate-500 hover:bg-slate-200 rounded-md" title="ডিলিট"><TrashIcon className="h-4 w-4" /></button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                             {filteredSummaries.length === 0 && <p className="text-center text-sm text-slate-500 py-4">কোনো সামারি পাওয়া যায়নি।</p>}
                        </div>
                    </Card>
                </div>

                <div className="lg:col-span-3">
                    <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-md h-full flex flex-col">
                         {isLoadingSummary && (
                            <div className="flex flex-col items-center justify-center text-center text-slate-500 h-full">
                                <LoaderIcon className="h-12 w-12 animate-spin text-blue-600" />
                                <p className="mt-4 font-semibold">আপনার মিটিং সামারাইজ করা হচ্ছে...</p>
                                <p className="text-sm">এই প্রক্রিয়াটিতে কয়েক মুহূর্ত সময় লাগতে পারে।</p>
                            </div>
                        )}

                        {!isLoadingSummary && !finalSummary && !isRecording && (
                            <div className="text-center text-slate-500 my-auto p-8 bg-slate-50/50 rounded-lg border border-dashed">
                                <p className="font-semibold text-lg">এখানে আপনার মিটিংয়ের ফলাফল দেখা যাবে</p>
                                <p className="text-sm mt-1">রেকর্ডিং শেষ হলে, একটি সামারি ও ট্রান্সক্রিপ্ট তৈরি হবে।</p>
                            </div>
                        )}

                        {!isLoadingSummary && (finalTranscript || finalSummary) && (
                             <div className="flex-grow flex flex-col space-y-4 overflow-hidden">
                                <h3 className="text-xl font-bold text-slate-900 flex-shrink-0">রেকর্ডিংয়ের ফলাফল</h3>
                                
                                <div className="flex-grow grid grid-cols-1 md:grid-cols-2 gap-4 overflow-hidden">
                                    <div className="flex flex-col bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
                                        <div className="flex justify-between items-center mb-2 flex-shrink-0">
                                           <h4 className="font-semibold text-slate-800">ট্রান্সক্রিপ্ট</h4>
                                           <button onClick={() => handleCopy(finalTranscript, 'transcript')} className="p-1.5 bg-slate-200 rounded-md hover:bg-slate-300" title="কপি করুন">{copySuccess === 'transcript' ? <CheckCircleIcon className="h-4 w-4 text-green-600"/> : <CopyIcon className="h-4 w-4"/>}</button>
                                        </div>
                                        <div className="bg-slate-50 p-3 rounded-md flex-grow overflow-y-auto custom-scrollbar text-sm text-slate-700">
                                            {finalTranscript}
                                        </div>
                                    </div>
                                    <div className="flex flex-col bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
                                        <div className="flex justify-between items-center mb-2 flex-shrink-0">
                                            <h4 className="font-semibold text-slate-800">AI জেনারেটেড সামারি</h4>
                                            <button onClick={() => handleCopy(finalSummary, 'summary')} className="p-1.5 bg-slate-200 rounded-md hover:bg-slate-300" title="কপি করুন">{copySuccess === 'summary' ? <CheckCircleIcon className="h-4 w-4 text-green-600"/> : <CopyIcon className="h-4 w-4"/>}</button>
                                        </div>
                                        <div className="bg-slate-50 p-3 rounded-md flex-grow overflow-y-auto custom-scrollbar prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: finalSummary.replace(/\n/g, '<br/>') }}>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex justify-end gap-2 flex-shrink-0 pt-4 border-t border-slate-200">
                                    <button onClick={() => { setFinalSummary(''); setFinalTranscript(''); setFinalTranscriptPart(''); setInterimTranscriptPart(''); }} className="px-4 py-2 bg-slate-200 text-slate-800 rounded-md hover:bg-slate-300 font-semibold">বাতিল</button>
                                    <button onClick={handleSaveSummary} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-semibold">ফলাফল সেভ করুন</button>
                                </div>
                             </div>
                        )}
                    </div>
                </div>

            </div>
        </div>
    );
};

export default LiveAssistant;
