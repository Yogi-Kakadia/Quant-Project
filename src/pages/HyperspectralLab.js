import React from 'react';
import { Square3Stack3DIcon, ChartBarIcon, RocketLaunchIcon } from '@heroicons/react/20/solid';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';

export default function HyperspectralLab() {
  const navigate = useNavigate();

  const handleLaunch = async () => {
    try {
      const response = await api.post('/experiments/', {
        name: "HSI Band Selection: Indian Pines",
        problem_name: "BandSelection",
        problem_config: { classifier: 'svm' },
        n_runs: 1
      });
      const data = response.data;
      
      await api.post(`/experiments/${data.id}/add_run/`, {
        algorithm_name: "HECO-PDE",
        config: { pop_size: 30, max_gen: 50 }
      });

      navigate(`/experiments/${data.id}`);
    } catch (error) {
      console.error("Failed to launch HSI simulation:", error);
      alert("Network Error: Could not connect to the research backend.");
    }
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      <header className="flex justify-between items-center bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-1.5 bg-emerald-100 rounded-lg">
            <Square3Stack3DIcon className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-slate-900">Hyperspectral Lab</h1>
            <p className="text-[10px] text-slate-500 font-medium">Wrapper-based band selection logic</p>
          </div>
        </div>
        <button onClick={handleLaunch} className="btn btn-primary bg-emerald-600 hover:bg-emerald-700 py-1 px-3 text-[10px]">
           <RocketLaunchIcon className="w-3 h-3 mr-1" />
           Execute
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-3 card bg-white border-slate-200 min-h-[250px] flex flex-col p-3 shadow-sm">
           <div className="flex items-center justify-between mb-2 border-b border-slate-100 pb-1">
             <div className="flex items-center gap-2">
               <ChartBarIcon className="w-3 h-3 text-emerald-500" />
               <h3 className="text-[10px] font-bold text-slate-900 uppercase">Spectral Analysis</h3>
             </div>
             <div className="bg-slate-100 px-1.5 py-0.5 rounded text-[9px] font-bold text-slate-500 uppercase">Indian Pines</div>
           </div>
           
           <div className="flex-1 bg-slate-50 border border-dashed border-slate-200 rounded-lg flex flex-col items-center justify-center text-slate-400 gap-2">
              <ChartBarIcon className="w-6 h-6 text-slate-200" />
              <p className="text-[10px] font-bold">Visualization Area</p>
           </div>
        </div>

        <div className="space-y-4">
          <div className="card bg-slate-50 border-slate-200 p-3">
             <h3 className="text-[9px] font-black text-slate-900 uppercase tracking-widest mb-1">Context</h3>
             <p className="text-[10px] text-slate-600 leading-tight">
               Identifies optimal band subsets via SVM wrapper.
             </p>
          </div>

          <div className="card bg-white border-slate-200 p-3 shadow-sm space-y-3">
             <h3 className="text-[9px] font-black text-slate-900 uppercase tracking-widest">Config</h3>
             <div>
                <label className="label text-[8px]">Classifier</label>
                <select className="input bg-slate-50 border-slate-200 py-0.5 text-[10px]">
                   <option>SVM</option>
                   <option>KNN</option>
                </select>
             </div>
             <div>
                <label className="label text-[8px]">Metrics</label>
                <div className="flex flex-wrap gap-1 mt-1">
                   <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 text-[8px] font-bold rounded">Acc</span>
                   <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 text-[8px] font-bold rounded">Kappa</span>
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
