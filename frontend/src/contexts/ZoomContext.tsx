import React, { createContext, useContext, useState, useEffect } from 'react';

interface ZoomContextType {
    zoomLevel: number;
    setZoomLevel: (level: number) => void;
    resetZoom: () => void;
}

const ZoomContext = createContext<ZoomContextType | undefined>(undefined);

export const ZoomProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    // Zoom level represents the multiplier (e.g. 1.0 = 100%, 1.2 = 120%)
    const [zoomLevel, setZoomLevel] = useState<number>(() => {
        const savedZoom = localStorage.getItem('ui_zoom');
        return savedZoom ? parseFloat(savedZoom) : 1.0;
    });

    useEffect(() => {
        localStorage.setItem('ui_zoom', zoomLevel.toString());
        // Changing the html font-size percentage will scale all 'rem' units in Tailwind CSS
        // Default is 100% (usually 16px).
        document.documentElement.style.fontSize = `${zoomLevel * 100}%`;
    }, [zoomLevel]);

    const resetZoom = () => setZoomLevel(1.0);

    return (
        <ZoomContext.Provider value={{ zoomLevel, setZoomLevel, resetZoom }}>
            {children}
        </ZoomContext.Provider>
    );
};

export const useZoom = () => {
    const context = useContext(ZoomContext);
    if (context === undefined) {
        throw new Error('useZoom must be used within a ZoomProvider');
    }
    return context;
};
