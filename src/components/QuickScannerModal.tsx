import React, { useState, useEffect, useRef } from 'react';
import { Scan, X, Camera, Keyboard, AlertCircle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { InventoryItem, ReferenceProduct } from '../types';

interface QuickScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onItemFound: (item: InventoryItem) => void;
  items: InventoryItem[];
  refProducts: ReferenceProduct[];
}

export const QuickScannerModal: React.FC<QuickScannerModalProps> = ({
  isOpen,
  onClose,
  onItemFound,
  items,
  refProducts,
}) => {
  const [manualCode, setManualCode] = useState('');
  const [useCamera, setUseCamera] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [matchedItem, setMatchedItem] = useState<{ item: InventoryItem; ref?: ReferenceProduct } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);

  useEffect(() => {
    if (isOpen) {
      setManualCode('');
      setScanError(null);
      setMatchedItem(null);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    } else {
      stopCamera();
    }
  }, [isOpen]);

  const stopCamera = async () => {
    if (html5QrCodeRef.current) {
      try {
        if (html5QrCodeRef.current.isScanning) {
          await html5QrCodeRef.current.stop();
        }
        await html5QrCodeRef.current.clear();
      } catch (err) {
        console.warn('Camera stop error', err);
      }
      html5QrCodeRef.current = null;
    }
  };

  const startCamera = async () => {
    try {
      setScanError(null);
      const scanner = new Html5Qrcode('qr-reader-target');
      html5QrCodeRef.current = scanner;
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
          handleSearch(decodedText);
        },
        () => {
          // ignore frame errors
        }
      );
    } catch (err: any) {
      console.error('Camera scan start failed', err);
      setScanError('Не удалось получить доступ к камере. Используйте ручной ввод или аппаратный 2D-сканер.');
      setUseCamera(false);
    }
  };

  const toggleCamera = () => {
    if (useCamera) {
      stopCamera();
      setUseCamera(false);
    } else {
      setUseCamera(true);
      setTimeout(() => {
        startCamera();
      }, 200);
    }
  };

  const handleSearch = (query: string) => {
    const clean = query.trim().toLowerCase();
    if (!clean) return;

    setScanError(null);

    // Search by inventory code, WB barcode, WB order, seller SKU, EAN
    const found = items.find(
      i =>
        i.inventoryNumber.toLowerCase() === clean ||
        i.wbBarcode?.toLowerCase() === clean ||
        i.wbMpSticker?.toLowerCase() === clean ||
        i.orderNumber?.toLowerCase() === clean
    );

    if (found) {
      const ref = refProducts.find(r => r.id === found.referenceProductId);
      setMatchedItem({ item: found, ref });
      // Play brief success audio beep
      playBeep();
      return;
    }

    // Also check if user scanned a Reference SKU
    const foundBySku = items.filter(i => {
      const ref = refProducts.find(r => r.id === i.referenceProductId);
      return ref?.sellerSku.toLowerCase() === clean || ref?.barcodeEan?.toLowerCase() === clean;
    });

    if (foundBySku.length > 0) {
      // Pick first active item
      const item = foundBySku[0];
      const ref = refProducts.find(r => r.id === item.referenceProductId);
      setMatchedItem({ item, ref });
      playBeep();
      return;
    }

    setScanError(`Товар с кодом / ШК "${query}" не найден в системе.`);
  };

  const playBeep = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.value = 0.15;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      setTimeout(() => {
        osc.stop();
        ctx.close();
      }, 100);
    } catch (e) {}
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSearch(manualCode);
    }
  };

  const handleSelect = () => {
    if (matchedItem) {
      onItemFound(matchedItem.item);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-slate-800 rounded-lg text-indigo-400">
              <Scan className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold">Сканирование штрих-кода</h3>
              <p className="text-xs text-slate-400">
                Поддержка 2D-сканера (HID-клавиатура) или камеры
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5 bg-slate-50">
          {/* Mode Switcher Buttons */}
          <div className="flex gap-2">
            <button
              onClick={() => {
                if (useCamera) toggleCamera();
              }}
              className={`flex-1 py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 border transition ${
                !useCamera
                  ? 'bg-white border-indigo-600 text-indigo-600 shadow-xs'
                  : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-white'
              }`}
            >
              <Keyboard className="w-4 h-4" />
              Сканер / Ввод (Enter)
            </button>
            <button
              onClick={toggleCamera}
              className={`flex-1 py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 border transition ${
                useCamera
                  ? 'bg-white border-indigo-600 text-indigo-600 shadow-xs'
                  : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-white'
              }`}
            >
              <Camera className="w-4 h-4" />
              Камера устройства
            </button>
          </div>

          {!useCamera ? (
            <div className="space-y-3">
              <label className="block text-xs sm:text-sm font-bold text-slate-800">
                Инвентарный код, ШК товара или артикул:
              </label>
              <div className="relative">
                <input
                  ref={inputRef}
                  type="text"
                  value={manualCode}
                  onChange={e => setManualCode(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="00-20260825-10001 или ШК WB..."
                  className="w-full text-base font-mono font-bold px-4 py-2.5 bg-white border border-slate-300 rounded-lg focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none text-slate-900 transition"
                  autoFocus
                />
                <button
                  onClick={() => handleSearch(manualCode)}
                  className="absolute right-1.5 top-1.5 bottom-1.5 px-3 bg-indigo-600 text-white rounded-md font-bold text-xs hover:bg-indigo-700 transition shadow-xs"
                >
                  Найти
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Подсказка: просто отсканируйте код сканером — поиск сработает автоматически при нажатии Enter.
              </p>
            </div>
          ) : (
            <div className="bg-slate-900 rounded-lg overflow-hidden flex flex-col items-center justify-center p-2 min-h-[220px]">
              <div id="qr-reader-target" className="w-full max-w-[280px]"></div>
              <p className="text-xs text-slate-400 mt-2">Наведите камеру на штрихкод Code128 или EAN</p>
            </div>
          )}

          {/* Scan Error Message */}
          {scanError && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-2.5 text-xs sm:text-sm text-rose-700">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-500 mt-0.5" />
              <span>{scanError}</span>
            </div>
          )}

          {/* Matched Item Card */}
          {matchedItem && (
            <div className="p-4 bg-white border border-emerald-300 rounded-xl shadow-xs space-y-2">
              <div className="flex items-center justify-between text-emerald-700 text-xs font-bold uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Товар успешно найден
                </span>
                <span className="font-mono text-xs">{matchedItem.item.currentState}</span>
              </div>
              <div className="font-mono font-bold text-lg text-slate-900">
                {matchedItem.item.inventoryNumber}
              </div>
              <div className="text-xs sm:text-sm font-semibold text-slate-800 truncate">
                {matchedItem.ref?.title || 'Без названия'}
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-500 font-mono">
                <span>SKU: {matchedItem.ref?.sellerSku || '—'}</span>
                <span>WB: {matchedItem.ref?.wbArticle || '—'}</span>
                <span>Ячейка: {matchedItem.item.storageCell || '—'}</span>
              </div>

              <button
                onClick={handleSelect}
                className="w-full mt-3 py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs transition"
              >
                <span>Перейти к карточке товара</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-white px-6 py-3 border-t border-slate-200 flex justify-end">
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="px-4 py-2 rounded-lg border border-slate-200 font-semibold text-xs sm:text-sm text-slate-700 hover:bg-slate-50 transition"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
};
