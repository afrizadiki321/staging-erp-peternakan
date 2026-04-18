import React from 'react';

export default function Input({ 
    label, 
    type = 'text', 
    id, 
    error, 
    className = '', 
    containerStyle = {}, 
    ...props 
}) {
    const inputId = id || `input-${Math.random().toString(36).substring(2, 9)}`;

    return (
        <div className="form-group" style={containerStyle}>
            {label && <label htmlFor={inputId}>{label}</label>}
            <input
                id={inputId}
                type={type}
                className={className}
                style={error ? { borderColor: 'var(--red-500)' } : {}}
                {...props}
            />
            {error && <div style={{ color: 'var(--red-600)', fontSize: '0.75rem', marginTop: 4 }}>{error}</div>}
        </div>
    );
}
