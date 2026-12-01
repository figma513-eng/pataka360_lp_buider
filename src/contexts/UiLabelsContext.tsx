import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  UiAppearanceHiddenMap,
  UiAppearanceLabelsMap,
  UiAppearanceSettingsConfig,
} from '../types/builder';
import { isUiLabelVisible, resolveUiLabel } from '../utils/uiAppearanceLabels';

const INSPECTOR_GUIDE_STORAGE_KEY = 'lynk_inspector_guide_visible_v1';

function readInitialInspectorGuide(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(INSPECTOR_GUIDE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export interface UiLabelsContextValue {
  labels: UiAppearanceLabelsMap;
  hiddenKeys: UiAppearanceHiddenMap;
  updatedAt: number;
  label: (key: string, fallback?: string) => string;
  isVisible: (key: string) => boolean;
  setAppearanceSettings: (next: UiAppearanceSettingsConfig) => void;
  showInspectorGuide: boolean;
  toggleInspectorGuide: () => void;
}

const DEFAULT_CONTEXT: UiLabelsContextValue = {
  labels: {},
  hiddenKeys: {},
  updatedAt: 0,
  label: (key, fallback) => resolveUiLabel(undefined, key, fallback),
  isVisible: () => true,
  setAppearanceSettings: () => {},
  showInspectorGuide: false,
  toggleInspectorGuide: () => {},
};

const UiLabelsContext = createContext<UiLabelsContextValue>(DEFAULT_CONTEXT);

interface UiLabelsProviderProps {
  settings: UiAppearanceSettingsConfig;
  onSettingsChange: (next: UiAppearanceSettingsConfig) => void;
  children: React.ReactNode;
}

export function UiLabelsProvider({
  settings,
  onSettingsChange,
  children,
}: UiLabelsProviderProps) {
  const labels = settings.labels;
  const hiddenKeys = settings.hiddenKeys ?? {};
  const updatedAt = settings.updatedAt;
  const [showInspectorGuide, setShowInspectorGuide] = useState<boolean>(readInitialInspectorGuide);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.appGuide = showInspectorGuide ? 'shown' : 'hidden';
    }
  }, [showInspectorGuide]);

  const toggleInspectorGuide = useCallback(() => {
    setShowInspectorGuide((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(INSPECTOR_GUIDE_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // ignore storage failures
      }
      return next;
    });
  }, []);

  const label = useCallback(
    (key: string, fallback?: string) => resolveUiLabel(labels, key, fallback),
    [labels]
  );

  const isVisible = useCallback(
    (key: string) => isUiLabelVisible(hiddenKeys, key),
    [hiddenKeys]
  );

  const value = useMemo<UiLabelsContextValue>(
    () => ({
      labels,
      hiddenKeys,
      updatedAt,
      label,
      isVisible,
      setAppearanceSettings: onSettingsChange,
      showInspectorGuide,
      toggleInspectorGuide,
    }),
    [
      labels,
      hiddenKeys,
      updatedAt,
      label,
      isVisible,
      onSettingsChange,
      showInspectorGuide,
      toggleInspectorGuide,
    ]
  );

  return <UiLabelsContext.Provider value={value}>{children}</UiLabelsContext.Provider>;
}

export function useUiLabel() {
  return useContext(UiLabelsContext);
}
