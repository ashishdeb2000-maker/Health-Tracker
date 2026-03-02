import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Pill, AlertCircle, FileText, Activity, ArrowLeft, History as HistoryIcon } from 'lucide-react';
import { getCurrentUser } from '../../utils/auth';
import { api } from '../../utils/api';

const History = () => {
    const user = getCurrentUser();
    const [records, setRecords] = useState([]);
    const [cumulativeMeds, setCumulativeMeds] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const loadedRecords = await api.get('/records');
                setRecords(loadedRecords);

                // Calculate cumulative medicine consumption
                const medsAggregation = {};

                loadedRecords.forEach(record => {
                    (record.medicines || []).forEach(med => {
                        if (!medsAggregation[med.name]) {
                            medsAggregation[med.name] = {
                                name: med.name,
                                totalGrams: 0,
                                occurrences: 0
                            };
                        }
                        medsAggregation[med.name].totalGrams += (med.totalGrams || 0);
                        medsAggregation[med.name].occurrences += 1;
                    });
                });

                // Convert object to sorted array
                const sortedMeds = Object.values(medsAggregation).sort((a, b) => b.totalGrams - a.totalGrams);
                setCumulativeMeds(sortedMeds);
            } catch (err) {
                console.error('Failed to fetch history', err);
            } finally {
                setIsLoading(false);
            }
        };
        fetchHistory();
    }, []);

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
                <div className="w-12 h-12 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin"></div>
                <p className="text-slate-400 font-black uppercase tracking-widest text-xs">Accessing Historical Intelligence...</p>
            </div>
        );
    }

    return (
        <div className="space-y-12 animate-fade-in pb-20">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
                <div>
                    <div className="flex items-center space-x-3 mb-6 text-emerald-400">
                        <HistoryIcon size={24} />
                        <span className="text-[10px] font-black uppercase tracking-[0.4em]">Vaulted Records</span>
                    </div>
                    <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight leading-none mb-4">Intelligence Archive</h1>
                    <p className="text-slate-400 font-medium text-lg max-w-xl">Your synchronized cumulative medical metadata and vaulted records.</p>
                </div>
                <Link to="/patient/upload" className="px-10 py-4 btn-primary-vibrant text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all hover:scale-105 active:scale-95 shadow-2xl shadow-indigo-500/20">
                    Initialize New Scan
                </Link>
            </div>

            <div className="glass-card rounded-[2.5rem] p-10 relative overflow-hidden border-white/5">
                <div className="absolute top-0 right-0 w-96 h-96 bg-purple-500/10 blur-[120px] rounded-full translate-x-1/2 -translate-y-1/2"></div>
                <div className="flex items-center space-x-5 mb-12 relative z-10">
                    <div className="bg-purple-500/10 text-purple-400 p-5 rounded-[1.5rem] border border-purple-500/20 shadow-xl shadow-purple-500/5">
                        <AlertCircle size={32} />
                    </div>
                    <div>
                        <h2 className="text-3xl font-black text-white tracking-tight">Lifetime Analytics</h2>
                        <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mt-1">Aggregated Intelligence across all documented compound exposure.</p>
                    </div>
                </div>

                {cumulativeMeds.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 relative z-10">
                        {cumulativeMeds.map((med, idx) => (
                            <div key={idx} className="glass-card rounded-3xl p-8 hover:border-purple-500/30 transition-all group bg-white/[0.03] border-white/5 shadow-2xl">
                                <div className="flex justify-between items-start mb-6">
                                    <h3 className="font-extrabold text-white text-xl group-hover:text-purple-400 transition-colors tracking-tight leading-tight">{med.name}</h3>
                                    <div className="bg-purple-500/10 text-purple-400 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border border-purple-500/20">
                                        {med.totalGrams.toFixed(2)} g
                                    </div>
                                </div>
                                <div className="flex items-center space-x-3 text-slate-500 mb-8 font-bold text-xs uppercase tracking-tight">
                                    <Pill size={16} className="text-purple-400" />
                                    <span>Detected in {med.occurrences} {med.occurrences === 1 ? 'instance' : 'instances'}</span>
                                </div>
                                <div className="bg-white/5 h-3 rounded-full overflow-hidden shadow-inner">
                                    <div
                                        className={`h-full rounded-full transition-all duration-[1500ms] bg-gradient-to-r from-purple-600 to-indigo-600`}
                                        style={{ width: `${Math.min((med.totalGrams / 15) * 100, 100)}%` }}
                                    ></div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-24 bg-white/[0.02] rounded-[2rem] border-2 border-dashed border-white/10 relative z-10">
                        <Activity size={64} className="mx-auto mb-8 text-slate-700 animate-pulse" />
                        <p className="text-slate-400 font-black uppercase tracking-[0.2em] text-xs mb-8">No medical signatures detected.</p>
                        <Link to="/patient/upload" className="text-indigo-400 font-black uppercase tracking-[0.3em] text-[10px] hover:text-indigo-300 transition-all bg-indigo-500/10 px-8 py-3 rounded-xl border border-indigo-500/20 hover:scale-105 active:scale-95">
                            Commence First Scan
                        </Link>
                    </div>
                )}
            </div>

            <div className="glass-card rounded-[2.5rem] border-white/5 overflow-hidden shadow-2xl">
                <div className="px-10 py-10 border-b border-white/5 bg-white/[0.02] flex items-center justify-between">
                    <div>
                        <h2 className="text-2xl font-black text-white tracking-tight">Intelligence Log</h2>
                        <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mt-1">Chronological history of synchronized clinical uploads.</p>
                    </div>
                    <div className="bg-emerald-500/10 text-emerald-400 px-5 py-2 rounded-xl border border-emerald-500/20 text-[10px] font-black uppercase tracking-widest">
                        {records.length} Verified
                    </div>
                </div>

                <div className="divide-y divide-white/5">
                    {records.length > 0 ? (
                        records.map((record) => (
                            <div key={record.id} className="p-10 hover:bg-white/[0.02] transition-colors group">
                                <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-10">
                                    <div className="flex items-center space-x-8">
                                        <div className="bg-slate-800 p-6 rounded-[2rem] border border-white/5 group-hover:border-indigo-500/40 transition-all group-hover:scale-110 shadow-xl">
                                            <FileText size={32} className="text-slate-400 group-hover:text-indigo-400" />
                                        </div>
                                        <div>
                                            <h3 className="text-2xl font-black text-white tracking-tight group-hover:text-indigo-400 transition-colors mb-2">{record.title}</h3>
                                            <div className="flex items-center space-x-4">
                                                <span className="text-[10px] font-black uppercase tracking-widest px-4 py-1.5 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20">{record.type}</span>
                                                <span className="text-slate-500 text-xs font-black leading-none uppercase tracking-widest opacity-60">• {record.date ? new Date(record.date).toLocaleDateString() : 'Recent'}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="mt-6 md:mt-0 text-[10px] font-black uppercase tracking-[0.3em] text-white bg-indigo-600/30 px-8 py-3 rounded-2xl border border-indigo-600/40 w-max shadow-xl shadow-indigo-600/10 group-hover:bg-indigo-600/50 transition-all">
                                        {record.medicines?.length || 0} Compounds Extracted
                                    </div>
                                </div>

                                {record.medicines && record.medicines.length > 0 && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 ml-0 md:ml-24">
                                        {record.medicines.map((med, i) => (
                                            <div key={i} className="bg-white/5 border border-white/5 rounded-3xl p-6 group/med hover:border-indigo-500/30 transition-all hover:bg-white/[0.08] shadow-lg">
                                                <div className="flex items-center space-x-5">
                                                    <div className="bg-indigo-500/20 p-2.5 rounded-xl text-indigo-400 group-hover/med:bg-indigo-500 group-hover/med:text-white transition-all">
                                                        <Pill size={18} />
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="font-extrabold text-white text-lg tracking-tight leading-none mb-2 group-hover/med:text-indigo-400 transition-colors">{med.name}</span>
                                                        <span className="text-slate-500 text-[10px] font-black uppercase tracking-widest opacity-80">{med.dosage} • {med.frequency}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))
                    ) : (
                        <div className="p-24 text-center text-slate-500 bg-white/[0.01]">
                            <p className="text-xl font-bold mb-4">Intelligence Archive is currently empty.</p>
                            <p className="text-slate-600 font-medium text-sm">Synchronize your first clinical document to populate the log.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default History;
