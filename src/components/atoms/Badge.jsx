import React from 'react';

export default function Badge({ children, variant = 'gray', className = '', style = {}, icon, ...props }) {
    const baseClass = `badge badge-${variant}`;
    const combinedClass = `${baseClass} ${className}`.trim();

    return (
        <span className={combinedClass} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', ...style }} {...props}>
            {icon && icon}
            {children}
        </span>
    );
}
