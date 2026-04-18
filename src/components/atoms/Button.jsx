import React from 'react';

/**
 * Atomic Design: Base Button Atom
 * Menggantikan standard HTML <button className="btn btn-X">
 * 
 * @param {string} variant - 'primary' | 'secondary' | 'danger'
 * @param {React.ReactNode} leftIcon - Komponen icon (misal dari lucide-react) 
 * @param {boolean} isLoading - Menampilkan indikator loading dan mendisable tombol
 */
export default function Button({
    children,
    variant = 'primary',
    leftIcon,
    rightIcon,
    isLoading = false,
    disabled = false,
    className = '',
    style = {},
    ...props
}) {
    const baseClass = `btn btn-${variant}`;
    const combinedClass = `${baseClass} ${className}`.trim();

    return (
        <button
            className={combinedClass}
            disabled={disabled || isLoading}
            style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                ...style
            }}
            {...props}
        >
            {/* Simple CSS spinner untuk loading */}
            {isLoading && (
                <div style={{
                    width: 14, height: 14, borderRadius: '50%',
                    border: '2px solid rgba(255,255,255,0.3)',
                    borderTopColor: 'inherit',
                    animation: 'spin 1s linear infinite'
                }} />
            )}
            
            {!isLoading && leftIcon && leftIcon}
            
            {children && <span>{children}</span>}
            
            {!isLoading && rightIcon && rightIcon}
            
            {/* Inline keyframes fallback in case generic spin isn't in global CSS */}
            <style>{`
                @keyframes spin { 100% { transform: rotate(360deg); } }
            `}</style>
        </button>
    );
}
