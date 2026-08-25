import React, { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';

interface BarcodeRendererProps {
  sellerSku: string;
  wbArticle?: string;
  inventoryNumber: string;
  showBorder?: boolean;
  scale?: number;
}

export const BarcodeRenderer: React.FC<BarcodeRendererProps> = ({
  sellerSku,
  wbArticle = '—',
  inventoryNumber,
  showBorder = true,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (svgRef.current && inventoryNumber) {
      try {
        JsBarcode(svgRef.current, inventoryNumber, {
          format: 'CODE128',
          displayValue: false, // Number is printed below with custom formatting
          height: 38,
          margin: 0,
          background: '#ffffff',
          lineColor: '#000000',
          width: 1.6,
        });
      } catch (err) {
        console.error('JsBarcode render error:', err);
      }
    }
  }, [inventoryNumber]);

  return (
    <div
      className={`relative bg-white text-black font-mono select-none flex flex-col justify-between items-center ${
        showBorder ? 'border-2 border-black rounded-sm shadow-sm' : ''
      }`}
      style={{
        width: '58mm',
        height: '40mm',
        padding: '2mm 3mm',
        boxSizing: 'border-box',
      }}
    >
      {/* 1. Seller SKU (Top) - 17pt Bold Monospace */}
      <div
        className="w-full text-center font-black tracking-wider truncate leading-tight"
        style={{ fontSize: '15pt', maxHeight: '7mm' }}
        title={sellerSku}
      >
        {sellerSku || 'АРТИКУЛ'}
      </div>

      {/* 2. WB Article (Center) - 17pt Bold Monospace */}
      <div
        className="w-full text-center font-black tracking-wide truncate leading-tight"
        style={{ fontSize: '15pt', maxHeight: '7mm' }}
        title={wbArticle}
      >
        {wbArticle || 'WB-ART'}
      </div>

      {/* 3. Barcode + Inventory Code (Bottom) */}
      <div className="w-full flex flex-col items-center justify-end">
        <div className="w-full flex justify-center items-center" style={{ height: '14mm' }}>
          <svg ref={svgRef} className="max-h-full max-w-full" />
        </div>
        <div
          className="w-full text-center font-bold tracking-tight mt-0.5 leading-none"
          style={{ fontSize: '10.5pt' }}
        >
          {inventoryNumber}
        </div>
      </div>
    </div>
  );
};
