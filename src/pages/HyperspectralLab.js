import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import PageHeader from '../components/Common/PageHeader';

const BAND_GROUPS = [
  { label: 'Visible',    range: '0.4–0.7 µm', bands: 32,  color: '#6366f1', pct: 16 },
  { label: 'NIR',        range: '0.7–1.0 µm', bands: 48,  color: '#22c55e', pct: 24 },
  { label: 'SWIR-I',     range: '1.0–1.8 µm', bands: 64,  color: '#f59e0b', pct: 32 },
  { label: 'SWIR-II',    range: '1.8–2.5 µm', bands: 56,  color: '#ef4444', pct: 28 },
];

const CLASSIFIERS = [
  { id: 'svm', label: 'SVM', desc: 'Support Vector Machine — best for small selected subsets' },
  { id: 'knn', label: 'KNN', desc: 'k-Nearest Neighbors — fast evaluation, noise-sensitive' },
  { id: 'rf',  label: 'RF',  desc: 'Random Forest — ensemble, robust to band redundancy' },
];

const DATASET_STATS = [
  { label: 'Total Bands', value: '200' },
  { label: 'Spatial Size', value: '145 × 145' },
  { label: 'Classes', value: '16' },
  { label: 'Samples', value: '10,249' },
];

const ALGO_PRESETS = [
  { label: 'Fast (30 pop, 50 gen)',   pop: 30,  gen: 50  },
  { label: 'Standard (50 pop, 100 gen)', pop: 50, gen: 100 },
  { label: 'Deep (100 pop, 200 gen)', pop: 100, gen: 200 },
];

export default function HyperspectralLab() {
  const navigate = useNavigate();
  const [classifier, setClassifier] = useState('svm');
  const [preset, setPreset] = useState(0);
  const [launching, setLaunching] = useState(false);

  const { pop, gen } = ALGO_PRESETS[preset];

  const handleLaunch = async () => {
    setLaunching(true);
    try {
      const response = await api.post('/experiments/', {
        name: `HSI Band Selection — Indian Pines (${classifier.toUpperCase()})`,
        problem_name: 'BandSelection',
        problem_config: { classifier },
      });
      const exp = response.data;
      await api.post(`/experiments/${exp.id}/add_run/`, {
        algorithm_name: 'HECO-PDE',
        config: { pop_size: pop, max_gen: gen },
      });
      navigate(`/experiments/${exp.id}`);
    } catch (err) {
      console.error(err);
      alert('Could not connect to the research backend.');
    } finally {
      setLaunching(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Hyperspectral Lab"
        subtitle="PCA-guided band selection on Indian Pines HSI dataset via HECO-PDE"
        actions={
          <button
            className="btn btn-primary"
            onClick={handleLaunch}
            disabled={launching}
            style={{ minWidth: 120 }}
          >
            {launching
              ? <><div className="spinner spinner-sm" style={{ marginRight: 6 }} />Launching…</>
              : '▶ Run Experiment'}
          </button>
        }
      />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 14, alignItems: 'start' }}>

        {/* Left — spectral bands + dataset info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

          {/* Spectral band bar */}
          <div className="card" style={{ padding: '14px 16px' }}>
            <div className="section-title" style={{ marginBottom: 12 }}>Indian Pines Spectral Coverage</div>
            <div style={{ display: 'flex', height: 40, borderRadius: 6, overflow: 'hidden', gap: 2 }}>
              {BAND_GROUPS.map(g => (
                <div
                  key={g.label}
                  style={{
                    flex: g.pct, background: g.color, opacity: 0.85,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}
                  title={`${g.label}: ${g.range} — ${g.bands} bands`}
                >
                  <span style={{ fontSize: 9, fontWeight: 800, color: 'white', letterSpacing: '0.04em' }}>
                    {g.label}
                  </span>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 16, marginTop: 10, flexWrap: 'wrap' }}>
              {BAND_GROUPS.map(g => (
                <div key={g.label} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <div style={{ width: 9, height: 9, borderRadius: 2, background: g.color, opacity: 0.85 }} />
                  <span style={{ fontSize: 10, color: 'var(--text-2)' }}>
                    <b>{g.bands}</b> {g.label} bands ({g.range})
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Dataset + objective table */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            {DATASET_STATS.map(s => (
              <div key={s.label} className="metric-card">
                <div className="metric-label">{s.label}</div>
                <div className="metric-value" style={{ color: 'var(--accent)' }}>{s.value}</div>
              </div>
            ))}
          </div>

          {/* Objectives panel */}
          <div className="card" style={{ padding: '14px 16px' }}>
            <div className="section-title" style={{ marginBottom: 10 }}>Bi-objective Problem</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <ObjectiveBox
                color="#6366f1"
                title="Minimise band count"
                desc="Select the smallest possible subset of spectral bands — reduces sensor cost, processing time, and storage."
                formula="min |S|"
              />
              <ObjectiveBox
                color="#22c55e"
                title="Maximise accuracy"
                desc="Wrapper fitness evaluated by the chosen classifier (SVM / KNN / RF) via stratified cross-validation."
                formula="max Acc(S)"
              />
            </div>
            <div style={{ marginTop: 10, padding: '8px 12px', background: 'var(--bg)', borderRadius: 6, border: '1px solid var(--border-sub)' }}>
              <span style={{ fontSize: 10, color: 'var(--text-2)' }}>
                HECO-PDE maintains an <b>external archive</b> of Pareto-optimal band subsets and applies PCA
                every {5} generations to identify redundant spectral axes, guiding mutation toward
                informative bands and away from correlated regions.
              </span>
            </div>
          </div>

          {/* PCA role explanation */}
          <div className="card" style={{ padding: '14px 16px' }}>
            <div className="section-title" style={{ marginBottom: 10 }}>How PCA Guides Band Selection</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { step: '1', color: '#6366f1', text: 'Population is projected into PCA space — correlated bands collapse to shared principal axes.' },
                { step: '2', color: '#f59e0b', text: 'PC explained-variance ratio identifies dominant spectral dimensions (usually PC1–PC5 capture >90%).' },
                { step: '3', color: '#22c55e', text: 'Mutation is biased along top PCA axes — promoting diverse, informative band subsets over random perturbation.' },
                { step: '4', color: '#ef4444', text: 'Archive stores the evolving Pareto front of (band-count, accuracy) pairs — visualised live in the experiment.' },
              ].map(({ step, color, text }) => (
                <div key={step} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <div style={{
                    width: 20, height: 20, borderRadius: '50%', background: color,
                    color: 'white', fontSize: 10, fontWeight: 800,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                  }}>{step}</div>
                  <span style={{ fontSize: 11, color: 'var(--text-2)', lineHeight: 1.5 }}>{text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right — config */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

          {/* Classifier selector */}
          <div className="card" style={{ padding: '14px 16px' }}>
            <div className="section-title" style={{ marginBottom: 10 }}>Classifier (Wrapper)</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {CLASSIFIERS.map(c => (
                <div
                  key={c.id}
                  onClick={() => setClassifier(c.id)}
                  style={{
                    padding: '8px 12px', borderRadius: 6, cursor: 'pointer',
                    border: `1.5px solid ${classifier === c.id ? 'var(--accent)' : 'var(--border)'}`,
                    background: classifier === c.id ? 'color-mix(in srgb, var(--accent) 8%, transparent)' : 'var(--bg)',
                    transition: 'all 0.12s',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, fontSize: 12, color: classifier === c.id ? 'var(--accent)' : 'var(--text)' }}>{c.label}</span>
                    {classifier === c.id && <span style={{ fontSize: 9, color: 'var(--accent)', fontWeight: 700 }}>SELECTED</span>}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--text-3)', marginTop: 2 }}>{c.desc}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Algorithm preset */}
          <div className="card" style={{ padding: '14px 16px' }}>
            <div className="section-title" style={{ marginBottom: 10 }}>Run Preset</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {ALGO_PRESETS.map((p, i) => (
                <div
                  key={i}
                  onClick={() => setPreset(i)}
                  style={{
                    padding: '8px 12px', borderRadius: 6, cursor: 'pointer',
                    border: `1.5px solid ${preset === i ? 'var(--accent)' : 'var(--border)'}`,
                    background: preset === i ? 'color-mix(in srgb, var(--accent) 8%, transparent)' : 'var(--bg)',
                    transition: 'all 0.12s',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontSize: 11, fontWeight: 600, color: preset === i ? 'var(--accent)' : 'var(--text)' }}>{p.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Summary */}
          <div className="card" style={{ padding: '14px 16px', background: 'var(--bg)' }}>
            <div className="section-title" style={{ marginBottom: 10 }}>Launch Summary</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {[
                ['Algorithm',   'HECO-PDE'],
                ['Dataset',     'Indian Pines (AVIRIS)'],
                ['Classifier',  classifier.toUpperCase()],
                ['Population',  `${pop} individuals`],
                ['Generations', `${gen} generations`],
                ['Objectives',  'Band count + Accuracy'],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                  <span style={{ color: 'var(--text-3)' }}>{k}</span>
                  <span style={{ fontWeight: 700, color: 'var(--text)' }}>{v}</span>
                </div>
              ))}
            </div>
            <button
              className="btn btn-primary"
              onClick={handleLaunch}
              disabled={launching}
              style={{ width: '100%', marginTop: 14 }}
            >
              {launching
                ? <><div className="spinner spinner-sm" style={{ marginRight: 6 }} />Launching…</>
                : '▶ Run Experiment'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ObjectiveBox({ color, title, desc, formula }) {
  return (
    <div style={{
      padding: '10px 12px', borderRadius: 8,
      border: `1.5px solid ${color}30`,
      background: `color-mix(in srgb, ${color} 5%, transparent)`,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color }}>{title}</span>
        <code style={{ fontSize: 11, background: `${color}20`, color, padding: '1px 6px', borderRadius: 4 }}>{formula}</code>
      </div>
      <p style={{ fontSize: 10, color: 'var(--text-2)', lineHeight: 1.5, margin: 0 }}>{desc}</p>
    </div>
  );
}
