
import React, { useState, useEffect } from 'react';
import { WhatsAppIcon, MessengerIcon, CheckCircleIcon, LoaderIcon, SaveIcon } from './icons';
import type { CompanyInfo } from '../types';
import AIActions from './AIActions';

interface SettingsProps {
  isWhatsAppConnected: boolean;
  onWhatsAppConnect: () => void;
  onWhatsAppDisconnect: () => void;
  isMessengerConnected: boolean;
  onMessengerConnect: () => void;
  onMessengerDisconnect: () => void;
  companyInfo: CompanyInfo;
  onCompanyInfoChange: (info: CompanyInfo) => void;
  privacyPolicy: string;
  onPrivacyPolicyChange: (policy: string) => void;
}

const Settings: React.FC<SettingsProps> = ({
  isWhatsAppConnected,
  onWhatsAppConnect,
  onWhatsAppDisconnect,
  isMessengerConnected,
  onMessengerConnect,
  onMessengerDisconnect,
  companyInfo,
  onCompanyInfoChange,
  privacyPolicy,
  onPrivacyPolicyChange,
}) => {
  const [showWhatsAppQR, setShowWhatsAppQR] = useState(false);
  const [isConnectingWhatsApp, setIsConnectingWhatsApp] = useState(false);
  const [showMessengerInput, setShowMessengerInput] = useState(false);
  const [messengerApiKey, setMessengerApiKey] = useState('');
  const [localCompanyInfo, setLocalCompanyInfo] = useState<CompanyInfo>(companyInfo);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [localPrivacyPolicy, setLocalPrivacyPolicy] = useState(privacyPolicy);
  const [policySaveSuccess, setPolicySaveSuccess] = useState(false);

  useEffect(() => {
    setLocalCompanyInfo(companyInfo);
  }, [companyInfo]);

  useEffect(() => {
    setLocalPrivacyPolicy(privacyPolicy);
  }, [privacyPolicy]);

  const handleCompanyInfoChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setLocalCompanyInfo({ ...localCompanyInfo, [e.target.name]: e.target.value });
  };
  
  const handleSaveCompanyInfo = () => {
    onCompanyInfoChange(localCompanyInfo);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };
  
  const handleSavePrivacyPolicy = () => {
    onPrivacyPolicyChange(localPrivacyPolicy);
    setPolicySaveSuccess(true);
    setTimeout(() => setPolicySaveSuccess(false), 2000);
  };

  const handleConnectWhatsApp = () => {
    setShowWhatsAppQR(true);
    setIsConnectingWhatsApp(true);
    // Simulate API call and connection
    setTimeout(() => {
      setIsConnectingWhatsApp(false);
      onWhatsAppConnect();
      setShowWhatsAppQR(false);
    }, 3000);
  };

  const handleConnectMessenger = () => {
    if(messengerApiKey.trim()){
        onMessengerConnect();
        setShowMessengerInput(false);
    } else {
        alert("Please enter a valid API key.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">⚙️ Settings</h1>
        <p className="text-slate-500 mt-1">Manage your integrations and company profile.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Message Integrations</h2>
            <div className="space-y-4">
                {/* WhatsApp */}
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                    <div className="flex items-center gap-3">
                        <WhatsAppIcon className="h-8 w-8" />
                        <div>
                            <p className="font-semibold text-slate-800">WhatsApp Business</p>
                            <p className={`text-sm ${isWhatsAppConnected ? 'text-green-600' : 'text-slate-500'}`}>
                                {isWhatsAppConnected ? 'Connected' : 'Not Connected'}
                            </p>
                        </div>
                    </div>
                    {isWhatsAppConnected ? (
                        <button onClick={onWhatsAppDisconnect} className="px-3 py-1.5 bg-red-100 text-red-700 text-sm font-bold rounded-md hover:bg-red-200">Disconnect</button>
                    ) : (
                        <button onClick={handleConnectWhatsApp} className="px-3 py-1.5 bg-blue-600 text-white text-sm font-bold rounded-md hover:bg-blue-700">Connect</button>
                    )}
                </div>
                {showWhatsAppQR && (
                     <div className="p-4 border border-dashed border-slate-300 rounded-lg text-center">
                        {isConnectingWhatsApp ? (
                            <div className="flex flex-col items-center gap-2 text-slate-600">
                                <LoaderIcon className="h-8 w-8 animate-spin" />
                                <span>Simulating connection...</span>
                            </div>
                        ) : (
                           <>
                            <img src="https://via.placeholder.com/150/000000/FFFFFF/?text=Scan+QR" alt="QR Code" className="mx-auto" />
                            <p className="text-sm mt-2 text-slate-500">Scan this QR code with your WhatsApp Business app.</p>
                           </>
                        )}
                    </div>
                )}

                {/* Messenger */}
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                    <div className="flex items-center gap-3">
                        <MessengerIcon className="h-8 w-8" />
                        <div>
                            <p className="font-semibold text-slate-800">Facebook Messenger</p>
                            <p className={`text-sm ${isMessengerConnected ? 'text-green-600' : 'text-slate-500'}`}>
                                {isMessengerConnected ? 'Connected' : 'Not Connected'}
                            </p>
                        </div>
                    </div>
                    {isMessengerConnected ? (
                        <button onClick={onMessengerDisconnect} className="px-3 py-1.5 bg-red-100 text-red-700 text-sm font-bold rounded-md hover:bg-red-200">Disconnect</button>
                    ) : (
                        <button onClick={() => setShowMessengerInput(true)} className="px-3 py-1.5 bg-blue-600 text-white text-sm font-bold rounded-md hover:bg-blue-700">Connect</button>
                    )}
                </div>
                 {showMessengerInput && !isMessengerConnected && (
                    <div className="p-4 border border-dashed border-slate-300 rounded-lg flex items-end gap-2">
                        <div className="flex-grow">
                             <label htmlFor="messenger-key" className="text-xs font-medium text-slate-600">API Key</label>
                             <input id="messenger-key" type="text" value={messengerApiKey} onChange={(e) => setMessengerApiKey(e.target.value)} placeholder="Paste API key here" className="w-full bg-slate-200 p-2 text-sm rounded-md" />
                        </div>
                        <button onClick={handleConnectMessenger} className="px-3 py-2 bg-blue-600 text-white text-sm font-bold rounded-md hover:bg-blue-700">Submit</button>
                    </div>
                )}
            </div>
        </div>
        
        <div className="bg-white border border-slate-200 rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Company Profile</h2>
            <div className="space-y-3">
                <div>
                    <label className="text-sm font-medium text-slate-700">Company Name</label>
                    <input name="name" value={localCompanyInfo.name} onChange={handleCompanyInfoChange} className="w-full bg-slate-100 p-2 rounded-md" />
                </div>
                 <div>
                    <label className="text-sm font-medium text-slate-700">Address</label>
                    <input name="address" value={localCompanyInfo.address} onChange={handleCompanyInfoChange} className="w-full bg-slate-100 p-2 rounded-md" />
                </div>
                 <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="text-sm font-medium text-slate-700">Phone</label>
                        <input name="phone" value={localCompanyInfo.phone} onChange={handleCompanyInfoChange} className="w-full bg-slate-100 p-2 rounded-md" />
                    </div>
                     <div>
                        <label className="text-sm font-medium text-slate-700">Website</label>
                        <input name="web" value={localCompanyInfo.web} onChange={handleCompanyInfoChange} className="w-full bg-slate-100 p-2 rounded-md" />
                    </div>
                 </div>
                 <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="text-sm font-medium text-slate-700">Brand Color</label>
                        <input name="logoColor" value={localCompanyInfo.logoColor} onChange={handleCompanyInfoChange} className="w-full bg-slate-100 p-2 rounded-md" />
                    </div>
                     <div>
                        <label className="text-sm font-medium text-slate-700">Default Currency</label>
                        <select name="currency" value={localCompanyInfo.currency} onChange={handleCompanyInfoChange} className="w-full bg-slate-100 p-2 rounded-md">
                            <option value="USD">USD ($)</option>
                            <option value="BDT">BDT (৳)</option>
                        </select>
                    </div>
                 </div>
                 <div className="flex justify-end pt-2">
                    <button onClick={handleSaveCompanyInfo} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700 transition-colors">
                        {saveSuccess ? <CheckCircleIcon className="h-5 w-5" /> : <SaveIcon className="h-5 w-5" />}
                        {saveSuccess ? 'Saved!' : 'Save Profile'}
                    </button>
                 </div>
            </div>
        </div>
      </div>
       <div className="bg-white border border-slate-200 rounded-lg shadow-md p-6">
            <div className="flex justify-between items-start">
                <div>
                    <h2 className="text-xl font-bold text-slate-900">Privacy Policy</h2>
                    <p className="text-sm text-slate-500 mt-1">This policy will be shown on generated website footers.</p>
                </div>
                <AIActions textToAnalyze={localPrivacyPolicy} promptContext="privacyPolicy" />
            </div>
            <textarea
                value={localPrivacyPolicy}
                onChange={(e) => setLocalPrivacyPolicy(e.target.value)}
                rows={10}
                className="w-full mt-4 bg-slate-100 p-3 rounded-md text-sm font-mono"
            />
            <div className="flex justify-end pt-4">
                <button onClick={handleSavePrivacyPolicy} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700 transition-colors">
                    {policySaveSuccess ? <CheckCircleIcon className="h-5 w-5" /> : <SaveIcon className="h-5 w-5" />}
                    {policySaveSuccess ? 'Saved!' : 'Save Policy'}
                </button>
            </div>
        </div>
    </div>
  );
};

// FIX: Add default export for the Settings component.
export default Settings;
