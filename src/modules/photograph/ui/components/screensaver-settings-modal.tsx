import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface ScreensaverSettingsModalProps {
  rows: number | null;
  autoRows: number;
  flipInterval: number;
  onClose: () => void;
  onApply: (rows: number | null, flipInterval: number) => void;
}

export const ScreensaverSettingsModal = ({
  rows,
  autoRows,
  flipInterval,
  onClose,
  onApply,
}: ScreensaverSettingsModalProps) => {
  const [tempRows, setTempRows] = useState(rows);
  const [tempFlipInterval, setTempFlipInterval] = useState(flipInterval);

  const handleApply = () => {
    onApply(tempRows, tempFlipInterval);
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-[500px] bg-gray-900/95 border-gray-800 backdrop-blur-sm">
        <DialogHeader>
          <DialogTitle className="text-white">Screensaver Settings</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {autoRows > 1 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <label
                  htmlFor="screensaver-rows"
                  className="text-base font-medium text-white"
                >
                  Rows: {tempRows ?? autoRows}
                </label>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  aria-pressed={tempRows === null}
                  onClick={() =>
                    setTempRows(tempRows === null ? autoRows : null)
                  }
                  className="text-gray-300 hover:bg-white/10 hover:text-white aria-pressed:bg-blue-600 aria-pressed:text-white"
                >
                  Auto
                </Button>
              </div>
              <input
                id="screensaver-rows"
                type="range"
                min="2"
                max="8"
                value={tempRows ?? autoRows}
                onChange={(e) => setTempRows(Number(e.target.value))}
                className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                style={{ accentColor: "#3B82F6" }}
              />
              <div className="flex justify-between text-gray-400 text-xs mt-2">
                <span>2</span>
                <span>5</span>
                <span>8</span>
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-white text-base font-medium">Delay:</label>
              <span className="text-white text-base">
                {(tempFlipInterval / 1000).toFixed(1)}s
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="5000"
              step="500"
              value={tempFlipInterval}
              onChange={(e) => setTempFlipInterval(Number(e.target.value))}
              className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
              style={{ accentColor: "#3B82F6" }}
            />
            <div className="flex justify-between text-gray-400 text-xs mt-2">
              <span>0</span>
              <span>1</span>
              <span>2</span>
              <span>3</span>
              <span>4</span>
              <span>5</span>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={onClose}
            className="flex-1 bg-gray-700/80 border-gray-600 text-white hover:bg-gray-700 hover:text-white"
          >
            Cancel
          </Button>
          <Button
            onClick={handleApply}
            className="flex-1 bg-blue-600 hover:bg-blue-500 text-white"
          >
            OK
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
