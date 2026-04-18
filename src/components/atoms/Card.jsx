import React from 'react';

export function Card({ children, className = '', style = {}, ...props }) {
    return (
        <div className={`card ${className}`.trim()} style={style} {...props}>
            {children}
        </div>
    );
}

export function CardHeader({ children, className = '', style = {}, ...props }) {
    return (
        <div className={`card-header ${className}`.trim()} style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            ...style 
        }} {...props}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
                {children}
            </h3>
        </div>
    );
}

export function CardBody({ children, className = '', style = {}, ...props }) {
    return (
        <div className={`card-body ${className}`.trim()} style={{ padding: '0px', ...style }} {...props}>
            {children}
        </div>
    );
}
