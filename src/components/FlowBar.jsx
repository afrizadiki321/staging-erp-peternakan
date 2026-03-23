import { useNavigate } from 'react-router-dom';

const STEPS = [
    { label: 'Produksi Kandang', path: '/produksi', icon: '🏭', step: 1 },
    { label: 'Kategori Telur', path: '/per-telur', icon: '🥚', step: 2 },
    { label: 'Keuangan Telur', path: '/keuangan-telur', icon: '💰', step: 3 },
];

export default function FlowBar({ activeStep }) {
    const navigate = useNavigate();

    return (
        <div className="flow-bar">
            {STEPS.map((s, idx) => (
                <div key={s.step} className="flow-bar-item">
                    <button
                        className={`flow-step ${activeStep === s.step ? 'active' : ''} ${activeStep > s.step ? 'completed' : ''}`}
                        onClick={() => navigate(s.path)}
                    >
                        <span className="flow-step-number">{s.icon}</span>
                        <span className="flow-step-label">{s.label}</span>
                    </button>
                    {idx < STEPS.length - 1 && (
                        <div className={`flow-arrow ${activeStep > s.step ? 'completed' : ''}`}>
                            <svg width="20" height="12" viewBox="0 0 20 12" fill="none">
                                <path d="M1 6H18M18 6L13 1M18 6L13 11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}
