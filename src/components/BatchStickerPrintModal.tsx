import React, { useState } from 'react';
import { Printer, X, Download, ZoomIn, ZoomOut, Check } from 'lucide-react';
import { BarcodeRenderer } from './BarcodeRenderer';
import { ReferenceProduct, InventoryItem } from '../types';

interface BatchStickerPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: Array<{ item: InventoryItem; ref?: ReferenceProduct }>;
}

export const BatchStickerPrintModal: React.FC<BatchStickerPrintModalProps> = ({
  isOpen,
  onClose,
  items,
}) => {
  const [zoom, setZoom] = useState<number>(1);
  const [copied, setCopied] = useState(false);

  if (!isOpen || items.length === 0) return null;

  const handlePrint = () => {
    // Generate clean printable HTML in an isolated iframe
    const printFrame = document.createElement('iframe');
    printFrame.style.position = 'fixed';
    printFrame.style.right = '0';
    printFrame.style.bottom = '0';
    printFrame.style.width = '0';
    printFrame.style.height = '0';
    printFrame.style.border = '0';
    document.body.appendChild(printFrame);

    const doc = printFrame.contentWindow?.document;
    if (!doc) return;

    // Collect all SVGs from the modal
    const renderedStickers = document.getElementById('printable-stickers-container')?.innerHTML || '';

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Печать этикеток PVZ.FLOW 58x40</title>
          <style>
            @media print {
              @page {
                size: 58mm 40mm;
                margin: 0;
              }
              html, body {
                margin: 0;
                padding: 0;
                background: #FFFFFF;
                color: #000000;
                font-family: 'Consolas', 'Courier New', monospace;
              }
              .sticker-print-page {
                width: 58mm;
                height: 40mm;
                page-break-after: always;
                box-sizing: border-box;
                display: flex;
                flex-direction: column;
                justify-content: space-between;
                align-items: center;
                padding: 2mm 3mm;
                overflow: hidden;
              }
              .sticker-print-page:last-child {
                page-break-after: auto;
              }
            }
          </style>
        </head>
        <body>
          ${renderedStickers}
        </body>
      </html>
    `);
    doc.close();

    setTimeout(() => {
      printFrame.contentWindow?.focus();
      printFrame.contentWindow?.print();
      setTimeout(() => {
        document.body.removeChild(printFrame);
      }, 1000);
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-slate-800 rounded-lg text-indigo-400">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold">Лента термоэтикеток 58×40 мм</h2>
              <p className="text-xs text-slate-400">
                Подготовлено к печати: {items.length} {items.length === 1 ? 'этикетка' : 'этикеток'} (Xprinter 356B)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Controls Bar */}
        <div className="bg-slate-50 px-6 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2">
            <span className="text-slate-600 font-medium">Масштаб предпросмотра:</span>
            <button
              onClick={() => setZoom(z => Math.max(0.7, z - 0.15))}
              className="p-1.5 bg-white border border-slate-200 rounded hover:bg-slate-50 text-slate-700 shadow-xs"
              title="Уменьшить"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="font-mono text-xs w-12 text-center text-slate-800 font-bold">{Math.round(zoom * 100)}%</span>
            <button
              onClick={() => setZoom(z => Math.min(1.6, z + 0.15))}
              className="p-1.5 bg-white border border-slate-200 rounded hover:bg-slate-50 text-slate-700 shadow-xs"
              title="Увеличить"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          <div className="text-xs text-slate-500 font-medium">
            Формат: 58×40 мм · 3 элемента (Артикул продавца, Артикул WB, ШК Code128 + Код)
          </div>
        </div>

        {/* Stickers Preview Area */}
        <div className="flex-1 overflow-y-auto p-8 bg-slate-100/70 flex flex-wrap justify-center gap-6">
          <div
            id="printable-stickers-container"
            className="flex flex-wrap justify-center gap-6"
            style={{ transform: `scale(${zoom})`, transformOrigin: 'top center', transition: 'transform 0.15s' }}
          >
            {items.map(({ item, ref }) => (
              <div key={item.id} className="sticker-print-page bg-white shadow-xs rounded border border-slate-300">
                <BarcodeRenderer
                  sellerSku={ref?.sellerSku || '—'}
                  wbArticle={ref?.wbArticle || '—'}
                  inventoryNumber={item.inventoryNumber}
                  showBorder={false}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="bg-white px-6 py-4 border-t border-slate-200 flex items-center justify-between">
          <div className="text-xs text-slate-500">
            Для печати без полей установите в диалоге принтера: <strong>Поля: Нет</strong>, <strong>Размер: 58x40</strong>.
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 font-semibold text-xs sm:text-sm text-slate-700 hover:bg-slate-50 transition"
            >
              Закрыть
            </button>
            <button
              onClick={handlePrint}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-xs transition"
            >
              <Printer className="w-4 h-4" />
              Распечатать все ({items.length} шт.)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
