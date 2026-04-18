import React from 'react';
import { X } from 'lucide-react';
import { Card, CardHeader, CardBody } from '../atoms/Card';

export default function Modal({ 
    isOpen, 
    onClose, 
    title, 
    icon, 
    children, 
    maxWidth = 500,
    closeOnOverlayClick = true
}) {
    if (!isOpen) return null;

    const handleOverlayClick = (e) => {
        if (closeOnOverlayClick && onClose) {
            onClose();
        }
    };

    return (
        <div className="modal-overlay" onClick={handleOverlayClick}>
            <div 
                className="modal" 
                onClick={(e) => e.stopPropagation()} 
                style={{ maxWidth, width: '100%', padding: 0 }}
            >
                <Card style={{ margin: 0, border: 'none', boxShadow: 'none' }}>
                    <CardHeader style={{ padding: '16px 20px', borderBottom: '1px solid var(--gray-200)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            {icon && icon}
                            <span style={{ fontSize: '1.1rem' }}>{title}</span>
                        </div>
                        {onClose && (
                            <button 
                                onClick={onClose} 
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-400)', padding: 4 }}
                            >
                                <X size={20} />
                            </button>
                        )}
                    </CardHeader>
                    <CardBody style={{ padding: '20px' }}>
                        {children}
                    </CardBody>
                </Card>
            </div>
        </div>
    );
}
