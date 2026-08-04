import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Database, Settings, AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function SettingsModal({ isOpen, onClose }) {
  const [activeTab, setActiveTab] = useState('database');
  const [dbStatus, setDbStatus] = useState({ active: 'none', mongoAvailable: false, connectionFellBackToSqlite: false });
  
  const [selectedDb, setSelectedDb] = useState('none');
  const [mongoUri, setMongoUri] = useState('');
  
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null); // 'success' or 'error'

  useEffect(() => {
    if (isOpen && window.api) {
      if (window.api.getDbStatus) {
        window.api.getDbStatus().then(status => {
          setDbStatus(status);
        });
      }
      
      if (window.api.getDbPreference) {
        window.api.getDbPreference().then(pref => {
          setSelectedDb(pref.dbType || 'auto');
          setMongoUri(pref.mongoUri || '');
          if (pref.mongoUri) {
            // If they have a saved URI, assume it's verified until they change it
            setVerificationResult('success');
          }
        });
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleVerifyUri = async () => {
    if (!mongoUri.trim() || !window.api || !window.api.verifyMongoUri) return;
    setIsVerifying(true);
    setVerificationResult(null);
    try {
      const isValid = await window.api.verifyMongoUri(mongoUri.trim());
      setVerificationResult(isValid ? 'success' : 'error');
    } catch (e) {
      setVerificationResult('error');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleUriChange = (e) => {
    setMongoUri(e.target.value);
    setVerificationResult(null); // reset verification when changed
  };

  const handleSaveAndRestart = () => {
    if (window.api && window.api.switchDb) {
      window.api.switchDb({ dbType: selectedDb, mongoUri: mongoUri.trim() });
    }
  };

  // Determine if we can save
  let canSave = selectedDb !== dbStatus.active;
  if (selectedDb === 'mongodb' && mongoUri.trim().length > 0 && verificationResult !== 'success') {
    canSave = false; // Prevent saving unverified custom URI
  }
  // If they just added/changed the URI for mongodb and verified it, they can save even if dbStatus.active is mongodb,
  // because the URI itself might have changed.
  if (selectedDb === 'mongodb' && verificationResult === 'success') {
    canSave = true; 
  }

  const modalContent = (
    <div className="fixed inset-0 bg-black/60 z-9999 flex items-center justify-center p-4">
      <div className="bg-apple-bg border border-apple-border rounded-xl shadow-2xl w-162.5 h-112.5 flex overflow-hidden flex-col">
        {/* Header */}
        <div className="h-12 border-b border-apple-border flex items-center justify-between px-4 bg-apple-sidebar">
          <h2 className="font-semibold text-gray-200">Settings</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-700 rounded-md transition-colors cursor-pointer">
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        {/* Content */}
        <div className="flex flex-1 overflow-hidden">
          {/* Settings Sidebar */}
          <div className="w-48 bg-[#25262b] border-r border-apple-border p-2">
            <button
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors cursor-pointer ${activeTab === 'general' ? 'bg-apple-blue text-white' : 'text-gray-300 hover:bg-gray-700/50'}`}
              onClick={() => setActiveTab('general')}
            >
              <Settings className="w-4 h-4" />
              General
            </button>
            <button
              className={`w-full flex items-center gap-2 px-3 py-2 mt-1 rounded-md text-sm transition-colors cursor-pointer ${activeTab === 'database' ? 'bg-apple-blue text-white' : 'text-gray-300 hover:bg-gray-700/50'}`}
              onClick={() => setActiveTab('database')}
            >
              <Database className="w-4 h-4" />
              Database
            </button>
          </div>

          {/* Settings Pane */}
          <div className="flex-1 p-6 bg-apple-bg overflow-y-auto">
            {activeTab === 'general' && (
              <div>
                <h3 className="text-lg font-medium text-gray-200 mb-4">General Settings</h3>
                <p className="text-sm text-gray-400">More settings can be added here in the future.</p>
              </div>
            )}
            
            {activeTab === 'database' && (
              <div>
                <h3 className="text-lg font-medium text-gray-200 mb-4">Database Configuration</h3>
                
                {dbStatus.connectionFellBackToSqlite && (
                  <div className="mb-4 bg-yellow-500/10 border border-yellow-500/50 p-3 rounded-md flex gap-3">
                    <AlertTriangle className="w-5 h-5 text-yellow-500 shrink-0 mt-0.5" />
                    <div className="text-sm text-yellow-200/90">
                      <strong>MongoDB Connection Failed!</strong><br />
                      We couldn't connect to your custom MongoDB URI. We have automatically fallen back to the local SQLite database so you can keep working. Please update and verify your URI below, or stick to our blazing fast local DB!
                    </div>
                  </div>
                )}

                <div className="space-y-4">
                  {/* MongoDB Option */}
                  <label className={`flex flex-col gap-2 p-3 rounded-md border ${selectedDb === 'mongodb' ? 'border-apple-blue bg-apple-blue/5' : 'border-apple-border'} ${!dbStatus.mongoAvailable && !mongoUri ? 'opacity-70' : 'cursor-pointer hover:bg-gray-800'}`}>
                    <div className="flex items-start gap-3">
                      <input 
                        type="radio" 
                        name="database" 
                        value="mongodb"
                        checked={selectedDb === 'mongodb'}
                        onChange={(e) => setSelectedDb(e.target.value)}
                        className="mt-1 cursor-pointer"
                      />
                      <div className="flex-1">
                        <div className="font-medium text-gray-200">MongoDB (Recommended)</div>
                        <div className="text-sm text-gray-400 mt-1">High performance NoSQL database. Use your local instance, or enter a custom connection string below (e.g. MongoDB Atlas).</div>
                        {!dbStatus.mongoAvailable && !mongoUri && (
                          <div className="text-xs text-apple-red mt-1 font-medium">Local MongoDB is not running. Enter a custom URI below if you have one.</div>
                        )}
                      </div>
                    </div>
                    
                    {/* Custom URI Input (Only enabled if MongoDB is selected) */}
                    <div className="ml-7 mt-2">
                      <label className="block text-xs font-medium text-gray-400 mb-1">Custom Connection String (URI)</label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="mongodb+srv://user:pass@cluster.mongodb.net/..."
                          value={mongoUri}
                          onChange={handleUriChange}
                          disabled={selectedDb !== 'mongodb'}
                          className="flex-1 bg-[#141414] border border-gray-700 rounded px-3 py-1.5 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-apple-blue disabled:opacity-50"
                        />
                        <button
                          onClick={handleVerifyUri}
                          disabled={selectedDb !== 'mongodb' || !mongoUri.trim() || isVerifying}
                          className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-white text-sm rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer"
                        >
                          {isVerifying ? 'Verifying...' : 'Verify'}
                        </button>
                      </div>
                      
                      {verificationResult === 'success' && (
                        <div className="flex items-center gap-1 text-green-500 text-xs mt-2 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Connection verified successfully!
                        </div>
                      )}
                      {verificationResult === 'error' && (
                        <div className="flex items-center gap-1 text-apple-red text-xs mt-2 font-medium">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Failed to connect. Please check the URI and try again.
                        </div>
                      )}
                    </div>
                  </label>

                  {/* SQLite Option */}
                  <label className={`flex items-start gap-3 p-3 rounded-md border ${selectedDb === 'sqlite' ? 'border-apple-blue bg-apple-blue/5' : 'border-apple-border'} cursor-pointer hover:bg-gray-800`}>
                    <input 
                      type="radio" 
                      name="database" 
                      value="sqlite"
                      checked={selectedDb === 'sqlite'}
                      onChange={(e) => setSelectedDb(e.target.value)}
                      className="mt-1 cursor-pointer"
                    />
                    <div>
                      <div className="font-medium text-gray-200">SQLite (Local File)</div>
                      <div className="text-sm text-gray-400 mt-1">Saves data to a local file on your computer. Requires no installation. Perfect for standalone use.</div>
                    </div>
                  </label>
                </div>

                <div className="mt-8 pt-4 border-t border-apple-border flex justify-end gap-3">
                  <button 
                    onClick={onClose}
                    className="px-4 py-2 rounded-md text-sm font-medium text-gray-300 hover:bg-gray-700 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleSaveAndRestart}
                    disabled={!canSave}
                    className="px-4 py-2 rounded-md text-sm font-medium bg-apple-blue text-white hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    Restart App to Apply
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
